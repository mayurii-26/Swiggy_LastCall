/**
 * food.ts — Express routes for Swiggy Food MCP
 *
 * Maps to Swiggy Food MCP server (mcp.swiggy.com/food):
 *   GET  /api/food/addresses              → get_addresses
 *   GET  /api/food/search                 → search_restaurants + get_restaurant_menu
 *   GET  /api/food/cart                   → get_food_cart
 *   POST /api/food/cart                   → update_food_cart
 *   DELETE /api/food/cart                 → flush_food_cart
 *   GET  /api/food/coupons                → fetch_food_coupons
 *   POST /api/food/coupons/apply          → apply_food_coupon
 *   POST /api/food/order                  → place_food_order (blocked in safe demo mode)
 *   GET  /api/food/order/:orderId/track   → track_food_order
 */

import { Router, Request, Response } from 'express';
import { callTool, McpAuthError } from '../mcpClient.js';
import { cache } from '../cache.js';
import {
  setCachedAddresses,
  getCachedAddresses,
  getDefaultAddressId,
  type SwiggyAddress,
} from '../addressCache.js';

export const foodRouter = Router();

const SAFE_DEMO = process.env.SAFE_DEMO_MODE !== 'false'; // default true

// ── Helpers ───────────────────────────────────────────────────────────────────

function handleError(res: Response, e: unknown) {
  if (e instanceof McpAuthError) {
    return res.status(401).json({ error: e.message, needsLogin: true });
  }
  const msg = e instanceof Error ? e.message : String(e);

  // Map known Swiggy error messages to friendly UI copy
  if (msg.includes('closed') || msg.includes('CLOSED')) {
    return res.status(409).json({ error: 'That restaurant is currently closed. Try searching again.', code: 'RESTAURANT_CLOSED' });
  }
  if (msg.includes('out of stock') || msg.includes('unavailable')) {
    return res.status(409).json({ error: 'That item is out of stock. Try a different option.', code: 'OUT_OF_STOCK' });
  }
  if (msg.includes('minimum')) {
    return res.status(400).json({ error: 'Minimum order not met. Please add more items.', code: 'MIN_ORDER' });
  }

  return res.status(500).json({ error: msg });
}

/** Fetch and cache the user's addresses */
async function ensureAddresses(): Promise<{ addresses: SwiggyAddress[]; defaultId: string }> {
  let addresses = getCachedAddresses();
  if (!addresses) {
    const result = await callTool<{ addresses: SwiggyAddress[]; resolution?: { defaultAddressId?: string } }>(
      'food', 'get_addresses', {}
    );
    addresses = result.addresses ?? [];
    setCachedAddresses(addresses, result.resolution?.defaultAddressId);
  }
  const defaultId = getDefaultAddressId();
  if (!defaultId) throw new Error('No delivery address found. Please add an address in the Swiggy app first.');
  return { addresses, defaultId };
}

// ── Addresses ─────────────────────────────────────────────────────────────────

foodRouter.get('/addresses', async (_req: Request, res: Response) => {
  try {
    const { addresses, defaultId } = await ensureAddresses();
    res.json({ addresses, defaultId });
  } catch (e) { handleError(res, e); }
});

// ── Search (restaurants → menus → filtered dishes) ───────────────────────────

foodRouter.get('/search', async (req: Request, res: Response) => {
  const { query = '', maxPrice, veg } = req.query as Record<string, string>;
  const cacheKey = `food:search:${query}:${maxPrice}:${veg}`;
  const cached = cache.get(cacheKey);
  if (cached) return res.json(cached);

  try {
    const { defaultId } = await ensureAddresses();

    // 1. Find open restaurants
    const restResult = await callTool<{ restaurants: SwiggyRestaurant[] }>(
      'food', 'search_restaurants', { addressId: defaultId, query }
    );
    const openRestaurants = (restResult.restaurants ?? [])
      .filter(r => r.availabilityStatus === 'OPEN')
      .slice(0, 5); // limit menu fetches

    if (!openRestaurants.length) {
      return res.json({ dishes: [], source: 'live' });
    }

    // 2. Fetch menus in parallel (use search_menu for keyword queries, get_restaurant_menu otherwise)
    const menuPromises = openRestaurants.map(async (restaurant) => {
      try {
        const useSearch = query.trim().length > 0;
        const menuData = useSearch
          ? await callTool<{ items: SwiggyMenuItem[] }>('food', 'search_menu', {
              addressId: defaultId, restaurantId: restaurant.restaurantId, query,
            })
          : await callTool<{ menu: SwiggyMenuCategory[] }>('food', 'get_restaurant_menu', {
              addressId: defaultId, restaurantId: restaurant.restaurantId,
            });

        const items = useSearch
          ? (menuData as any).items ?? []
          : flattenMenu((menuData as any).menu ?? []);

        return items.map((item: SwiggyMenuItem) => ({
          id:         item.menuItemId ?? item.id,
          restaurant: restaurant.name,
          restaurantId: restaurant.restaurantId,
          name:       item.name,
          price:      item.price ?? item.defaultPrice ?? 0,
          rating:     restaurant.avgRating ?? 4.0,
          eta:        restaurant.sla?.deliveryTime ? `${restaurant.sla.deliveryTime} min` : '30 min',
          veg:        item.isVeg ?? false,
          inStock:    item.inStock ?? true,
          emoji:      item.isVeg ? '🥗' : '🍗',
          imageUrl:   item.imageUrl ?? null,
        }));
      } catch {
        return [];
      }
    });

    const nestedDishes = await Promise.all(menuPromises);
    let dishes: NormalisedDish[] = nestedDishes.flat();

    // 3. Filter in our code (Runway's budget logic)
    const max = maxPrice ? Number(maxPrice) : Infinity;
    dishes = dishes.filter(d => {
      if (!d.inStock) return false;
      if (d.price > max) return false;
      if (veg === 'true' && !d.veg) return false;
      if (veg === 'false' && d.veg) return false;
      return true;
    });

    // Sort by price (cheapest first) then rating
    dishes.sort((a, b) => a.price - b.price || b.rating - a.rating);
    dishes = dishes.slice(0, 10);

    const result = { dishes, source: 'live' };
    cache.set(cacheKey, result, 60_000);
    res.json(result);

  } catch (e) { handleError(res, e); }
});

// ── Cart ──────────────────────────────────────────────────────────────────────

foodRouter.get('/cart', async (_req: Request, res: Response) => {
  try {
    const { defaultId } = await ensureAddresses();
    const cart = await callTool('food', 'get_food_cart', { addressId: defaultId });
    res.json(cart);
  } catch (e) { handleError(res, e); }
});

foodRouter.post('/cart', async (req: Request, res: Response) => {
  try {
    const { defaultId } = await ensureAddresses();
    const { restaurantId, restaurantName, cartItems } = req.body as {
      restaurantId: string; restaurantName: string;
      cartItems: Array<{ menu_item_id: string; quantity: number }>;
    };
    const cart = await callTool('food', 'update_food_cart', {
      addressId: defaultId, restaurantId, restaurantName, cartItems,
    });
    res.json(cart);
  } catch (e) { handleError(res, e); }
});

foodRouter.delete('/cart', async (_req: Request, res: Response) => {
  try {
    const { defaultId } = await ensureAddresses();
    const result = await callTool('food', 'flush_food_cart', { addressId: defaultId });
    res.json(result);
  } catch (e) { handleError(res, e); }
});

// ── Coupons ───────────────────────────────────────────────────────────────────

foodRouter.get('/coupons', async (_req: Request, res: Response) => {
  try {
    const { defaultId } = await ensureAddresses();
    const coupons = await callTool('food', 'fetch_food_coupons', { addressId: defaultId });
    res.json(coupons);
  } catch (e) { handleError(res, e); }
});

foodRouter.post('/coupons/apply', async (req: Request, res: Response) => {
  try {
    const { defaultId } = await ensureAddresses();
    const { couponCode } = req.body as { couponCode: string };
    const result = await callTool('food', 'apply_food_coupon', { couponCode, addressId: defaultId });
    res.json(result);
  } catch (e) { handleError(res, e); }
});

// ── Place order ───────────────────────────────────────────────────────────────

foodRouter.post('/order', async (req: Request, res: Response) => {
  if (SAFE_DEMO) {
    // Safe demo mode: show what WOULD be sent, but don't actually call place_food_order
    return res.status(200).json({
      safeDemoMode: true,
      message: 'Safe demo mode is ON — order not placed. Toggle "Safe demo" OFF in Demo Controls to place real orders.',
      wouldSend: req.body,
    });
  }

  try {
    const { defaultId } = await ensureAddresses();
    // Safety: check cart total before placing
    const cart = await callTool<{ data?: { pricing?: { to_pay?: number } } }>(
      'food', 'get_food_cart', { addressId: defaultId }
    );
    const toPay = cart?.data?.pricing?.to_pay ?? 0;
    if (toPay > 1000) {
      return res.status(400).json({
        error: `Cart total ₹${toPay} exceeds the ₹1000 cap. Please remove some items.`,
        code: 'CART_CAP_EXCEEDED',
      });
    }

    // Idempotency guard: check for active orders first
    try {
      const active = await callTool<{ orders?: Array<{ orderId: string }> }>(
        'food', 'get_food_orders', { addressId: defaultId, status: 'active' }
      );
      if (active?.orders?.length) {
        return res.status(409).json({
          error: 'You already have an active order. Track it before placing a new one.',
          existingOrderId: active.orders[0].orderId,
          code: 'ACTIVE_ORDER_EXISTS',
        });
      }
    } catch {}

    const order = await callTool('food', 'place_food_order', {
      addressId: defaultId, paymentMethod: 'Cash',
    });
    res.json(order);
  } catch (e) { handleError(res, e); }
});

// ── Track order ───────────────────────────────────────────────────────────────

foodRouter.get('/order/:orderId/track', async (req: Request, res: Response) => {
  try {
    const result = await callTool<{
      orders?: Array<{ orderStatus: string; etaText?: string; courierName?: string }>;
    }>('food', 'track_food_order', { orderId: req.params.orderId });

    // Map Swiggy statuses to our 4-step stepper
    const rawStatus = result?.orders?.[0]?.orderStatus ?? 'placed';
    res.json({
      orderId: req.params.orderId,
      status:  mapFoodStatus(rawStatus),
      etaText: result?.orders?.[0]?.etaText ?? '',
      raw:     result,
    });
  } catch (e) { handleError(res, e); }
});

// ── Status mappers ────────────────────────────────────────────────────────────

function mapFoodStatus(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes('accept') || r.includes('confirm') || r.includes('place')) return 'Placed';
  if (r.includes('prepar') || r.includes('cook'))                            return 'Preparing';
  if (r.includes('pick') || r.includes('way') || r.includes('transit'))     return 'Out for delivery';
  if (r.includes('deliver'))                                                 return 'Delivered';
  return 'Placed';
}

// ── Type stubs (Swiggy response shapes) ──────────────────────────────────────

interface SwiggyRestaurant {
  restaurantId: string;
  name: string;
  availabilityStatus: string;
  avgRating?: number;
  sla?: { deliveryTime?: number };
}
interface SwiggyMenuItem {
  menuItemId?: string; id?: string;
  name: string; price?: number; defaultPrice?: number;
  isVeg?: boolean; inStock?: boolean; imageUrl?: string;
}
interface SwiggyMenuCategory {
  items?: SwiggyMenuItem[];
  subcategories?: Array<{ items?: SwiggyMenuItem[] }>;
}
interface NormalisedDish {
  id: string; restaurant: string; restaurantId: string;
  name: string; price: number; rating: number; eta: string;
  veg: boolean; inStock: boolean; emoji: string; imageUrl: string | null;
}

function flattenMenu(menu: SwiggyMenuCategory[]): SwiggyMenuItem[] {
  const items: SwiggyMenuItem[] = [];
  for (const cat of menu) {
    if (cat.items) items.push(...cat.items);
    for (const sub of cat.subcategories ?? []) {
      if (sub.items) items.push(...sub.items);
    }
  }
  return items;
}
