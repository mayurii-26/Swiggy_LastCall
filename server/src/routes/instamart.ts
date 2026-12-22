/**
 * instamart.ts — Express routes for Swiggy Instamart MCP
 *
 * Maps to Swiggy Instamart MCP server (mcp.swiggy.com/im):
 *   GET  /api/im/search           → search_products
 *   GET  /api/im/gotos            → your_go_to_items
 *   GET  /api/im/cart             → get_cart
 *   POST /api/im/cart             → update_cart (REPLACES whole cart)
 *   DELETE /api/im/cart           → clear_cart
 *   POST /api/im/order            → checkout (blocked in safe demo)
 *   GET  /api/im/order/:id/track  → get_delivery_status
 */

import { Router, Request, Response } from 'express';
import { callTool, McpAuthError } from '../mcpClient.js';
import { cache } from '../cache.js';
import { getCachedAddresses, getDefaultAddressId, setCachedAddresses, type SwiggyAddress } from '../addressCache.js';

export const imRouter = Router();

const SAFE_DEMO = process.env.SAFE_DEMO_MODE !== 'false';

function handleError(res: Response, e: unknown) {
  if (e instanceof McpAuthError) {
    return res.status(401).json({ error: e.message, needsLogin: true });
  }
  const msg = e instanceof Error ? e.message : String(e);

  if (msg.includes('minimum') || msg.includes('min order')) {
    return res.status(400).json({ error: 'Minimum cart value is ₹99. Please add more items.', code: 'MIN_ORDER' });
  }
  if (msg.toLowerCase().includes('serviceable') || msg.toLowerCase().includes('address')) {
    return res.status(409).json({ error: 'Instamart is not serviceable at your address.', code: 'NOT_SERVICEABLE' });
  }
  return res.status(500).json({ error: msg });
}

/** Shared address resolver — reuses Food's address cache */
async function getAddressId(): Promise<string> {
  let addresses = getCachedAddresses();
  if (!addresses) {
    // Instamart uses same get_addresses tool on the food server
    const result = await callTool<{ addresses: SwiggyAddress[]; resolution?: { defaultAddressId?: string } }>(
      'food', 'get_addresses', {}
    );
    addresses = result.addresses ?? [];
    setCachedAddresses(addresses, result.resolution?.defaultAddressId);
  }
  const id = getDefaultAddressId();
  if (!id) throw new Error('No delivery address. Please add one in your Swiggy app.');
  return id;
}

// ── Search products ───────────────────────────────────────────────────────────

imRouter.get('/search', async (req: Request, res: Response) => {
  const { query = '', maxPrice } = req.query as Record<string, string>;
  const cacheKey = `im:search:${query}:${maxPrice}`;
  const cached = cache.get(cacheKey);
  if (cached) return res.json(cached);

  try {
    const addressId = await getAddressId();
    const result = await callTool<{ products?: SwiggyProduct[] }>(
      'im', 'search_products', { addressId, query }
    );

    const max = maxPrice ? Number(maxPrice) : Infinity;
    const products = (result.products ?? [])
      .filter(p => p.isInStockAndAvailable)
      .flatMap(p =>
        // Use variations (spinId/skuId), not parent product
        (p.variations ?? [{ spinId: p.id, skuId: p.id, price: p.price, name: p.name, unit: p.unit }])
          .filter((v: SwiggyVariation) => v.price <= max)
          .map((v: SwiggyVariation) => ({
            id:      p.id,
            spinId:  v.spinId,
            skuId:   v.skuId,
            name:    v.name ?? p.name,
            price:   v.price,
            unit:    v.unit ?? p.unit ?? '',
            emoji:   '🛒',
            category: p.category ?? '',
            isInStockAndAvailable: true,
          }))
      )
      .slice(0, 20);

    const payload = { products, source: 'live' };
    cache.set(cacheKey, payload, 60_000);
    res.json(payload);
  } catch (e) { handleError(res, e); }
});

// ── Go-to items (staples one-tap add) ────────────────────────────────────────

imRouter.get('/gotos', async (_req: Request, res: Response) => {
  try {
    const addressId = await getAddressId();
    const result = await callTool('im', 'your_go_to_items', { addressId });
    res.json(result);
  } catch (e) { handleError(res, e); }
});

// ── Cart ──────────────────────────────────────────────────────────────────────

imRouter.get('/cart', async (_req: Request, res: Response) => {
  try {
    const addressId = await getAddressId();
    const cart = await callTool('im', 'get_cart', { addressId });
    res.json(cart);
  } catch (e) { handleError(res, e); }
});

imRouter.post('/cart', async (req: Request, res: Response) => {
  try {
    const addressId = await getAddressId();
    const { items } = req.body as { items: Array<{ spinId: string; skuId: string; quantity: number }> };

    // Validate cart warnings before updating
    const cart = await callTool<{
      cartWarning?: string; addressWarning?: string;
      unserviceableItems?: unknown[];
    }>('im', 'get_cart', { addressId });

    if (cart?.addressWarning) {
      // Address changed: clear first
      await callTool('im', 'clear_cart', { addressId });
    }

    // update_cart REPLACES the whole cart
    const updated = await callTool('im', 'update_cart', { selectedAddressId: addressId, items });
    res.json(updated);
  } catch (e) { handleError(res, e); }
});

imRouter.delete('/cart', async (_req: Request, res: Response) => {
  try {
    const addressId = await getAddressId();
    const result = await callTool('im', 'clear_cart', { addressId });
    res.json(result);
  } catch (e) { handleError(res, e); }
});

// ── Checkout ──────────────────────────────────────────────────────────────────

imRouter.post('/order', async (req: Request, res: Response) => {
  if (SAFE_DEMO) {
    return res.json({
      safeDemoMode: true,
      message: 'Safe demo mode is ON — order not placed. Toggle "Safe demo" OFF in Demo Controls to place real orders.',
      wouldSend: req.body,
    });
  }

  try {
    const addressId = await getAddressId();

    // Pre-checkout validation
    const cart = await callTool<{
      cartWarning?: string; addressWarning?: string;
      unserviceableItems?: unknown[];
      pricing?: { totalAmount?: number };
    }>('im', 'get_cart', { addressId });

    if (cart?.unserviceableItems?.length) {
      return res.status(409).json({
        error: 'Some items are not serviceable at your address. Please remove them and try again.',
        code: 'UNSERVICEABLE_ITEMS',
      });
    }

    const total = cart?.pricing?.totalAmount ?? 0;
    if (total < 99) {
      return res.status(400).json({
        error: `Cart total ₹${total} is below the ₹99 minimum. Please add more items.`,
        code: 'MIN_ORDER',
      });
    }

    // Idempotency: check for active Instamart orders first
    try {
      const active = await callTool<{ orders?: Array<{ orderId: string }> }>(
        'im', 'get_orders', { addressId, status: 'active' }
      );
      if (active?.orders?.length) {
        return res.status(409).json({
          error: 'You have an active Instamart order. Track it before placing another.',
          existingOrderId: active.orders[0].orderId,
          code: 'ACTIVE_ORDER_EXISTS',
        });
      }
    } catch {}

    const order = await callTool('im', 'checkout', { addressId, paymentMethod: 'COD' });
    res.json(order);
  } catch (e) { handleError(res, e); }
});

// ── Track delivery ────────────────────────────────────────────────────────────

imRouter.get('/order/:orderId/track', async (req: Request, res: Response) => {
  try {
    const addressId = await getAddressId();
    const result = await callTool<{
      status?: string; disabled?: boolean; pollIntervalSec?: number; etaText?: string;
    }>('im', 'get_delivery_status', { orderId: req.params.orderId, addressId });

    // If disabled=true, stop polling
    res.json({
      orderId:         req.params.orderId,
      status:          mapIMStatus(result?.status ?? ''),
      disabled:        result?.disabled ?? false,
      pollIntervalSec: result?.pollIntervalSec ?? 30,
      etaText:         result?.etaText ?? '',
    });
  } catch (e) { handleError(res, e); }
});

function mapIMStatus(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes('place') || r.includes('confirm'))    return 'Placed';
  if (r.includes('pack') || r.includes('prepar'))      return 'Preparing';
  if (r.includes('way') || r.includes('dispatch'))     return 'Out for delivery';
  if (r.includes('deliver'))                           return 'Delivered';
  if (r.includes('cancel'))                            return 'Cancelled';
  return 'Placed';
}

interface SwiggyVariation {
  spinId: string; skuId: string; price: number;
  name?: string; unit?: string;
}
interface SwiggyProduct {
  id: string; name: string; price: number; unit?: string;
  isInStockAndAvailable: boolean; category?: string;
  variations?: SwiggyVariation[];
}
