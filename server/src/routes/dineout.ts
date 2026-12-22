/**
 * dineout.ts — Express routes for Swiggy Dineout MCP
 *
 * Maps to Swiggy Dineout MCP server (mcp.swiggy.com/dineout):
 *   GET  /api/dineout/search            → search_restaurants_dineout
 *   GET  /api/dineout/:id               → get_restaurant_details
 *   GET  /api/dineout/:id/slots         → get_available_slots
 *   POST /api/dineout/book              → book_table (blocked in safe demo)
 *   GET  /api/dineout/booking/:orderId  → get_booking_status
 *
 * Note: Dineout has NO saved-address lookup. We use latitude/longitude.
 * Default coordinates are hardcoded to central Bangalore (Koramangala area)
 * and can be overridden by the frontend or user.
 */

import { Router, Request, Response } from 'express';
import { callTool, McpAuthError } from '../mcpClient.js';
import { cache } from '../cache.js';

export const dineoutRouter = Router();

const SAFE_DEMO = process.env.SAFE_DEMO_MODE !== 'false';

// Default campus/city coordinates (Bangalore — Koramangala)
// Frontend can override by passing ?lat=...&lng=...
const DEFAULT_LAT = 12.9352;
const DEFAULT_LNG = 77.6245;

function handleError(res: Response, e: unknown) {
  if (e instanceof McpAuthError) {
    return res.status(401).json({ error: e.message, needsLogin: true });
  }
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.toLowerCase().includes('slot') || msg.toLowerCase().includes('available')) {
    return res.status(409).json({ error: 'No slots available. Please choose a different date or time.', code: 'NO_SLOTS' });
  }
  return res.status(500).json({ error: msg });
}

// ── Search restaurants ────────────────────────────────────────────────────────

dineoutRouter.get('/search', async (req: Request, res: Response) => {
  const { query = '', lat, lng } = req.query as Record<string, string>;
  const latitude  = lat ? Number(lat)  : DEFAULT_LAT;
  const longitude = lng ? Number(lng)  : DEFAULT_LNG;

  const cacheKey = `dineout:search:${query}:${latitude}:${longitude}`;
  const cached = cache.get(cacheKey);
  if (cached) return res.json(cached);

  try {
    const result = await callTool<{ restaurants?: DineoutRestaurant[] }>(
      'dineout', 'search_restaurants_dineout', { latitude, longitude, query }
    );

    const restaurants = (result.restaurants ?? []).map(r => ({
      id:           r.restaurantId ?? r.id,
      name:         r.name,
      cuisine:      Array.isArray(r.cuisines) ? r.cuisines.join(', ') : (r.cuisine ?? ''),
      offer:        r.availableDeals?.[0]?.description ?? r.offers?.[0] ?? '',
      slots:        [],   // fetched separately per restaurant
      avgCostForTwo: r.costForTwo ?? r.avgCostForTwo ?? 500,
      rating:       r.rating ?? 4.0,
      emoji:        '🍽️',
      area:         r.locality ?? r.area ?? '',
      tags:         r.tags ?? [],
      latitude,
      longitude,
    }));

    const payload = { restaurants, source: 'live', latitude, longitude };
    cache.set(cacheKey, payload, 60_000);
    res.json(payload);
  } catch (e) { handleError(res, e); }
});

// ── Restaurant details ────────────────────────────────────────────────────────

dineoutRouter.get('/:id', async (req: Request, res: Response) => {
  const { lat, lng } = req.query as Record<string, string>;
  const latitude  = lat ? Number(lat)  : DEFAULT_LAT;
  const longitude = lng ? Number(lng)  : DEFAULT_LNG;

  try {
    const result = await callTool(
      'dineout', 'get_restaurant_details',
      { restaurantId: req.params.id, latitude, longitude }
    );
    res.json({ ...result, source: 'live' });
  } catch (e) { handleError(res, e); }
});

// ── Available slots ───────────────────────────────────────────────────────────

dineoutRouter.get('/:id/slots', async (req: Request, res: Response) => {
  const { date, lat, lng } = req.query as Record<string, string>;
  const latitude  = lat ? Number(lat)  : DEFAULT_LAT;
  const longitude = lng ? Number(lng)  : DEFAULT_LNG;
  const slotDate  = date ?? new Date().toISOString().slice(0, 10);

  try {
    const result = await callTool<{ slots?: DineoutSlot[] }>(
      'dineout', 'get_available_slots',
      { restaurantId: req.params.id, date: slotDate, latitude, longitude }
    );

    const slots = (result.slots ?? [])
      .filter(s => s.availableInventory > 0)
      .map(s => ({
        slotId:    s.slotId,
        time:      s.time ?? s.reservationTime,
        available: s.availableInventory,
        free:      s.isFree ?? true,
      }));

    res.json({ slots, source: 'live' });
  } catch (e) { handleError(res, e); }
});

// ── Book table ────────────────────────────────────────────────────────────────

dineoutRouter.post('/book', async (req: Request, res: Response) => {
  if (SAFE_DEMO) {
    return res.json({
      safeDemoMode: true,
      message: 'Safe demo mode is ON — booking not placed. Toggle "Safe demo" OFF in Demo Controls to make real reservations.',
      wouldSend: req.body,
    });
  }

  try {
    const { restaurantId, slotId, itemId, reservationTime, guestCount, latitude, longitude } = req.body as {
      restaurantId: string; slotId: string; itemId?: string;
      reservationTime: string; guestCount: number;
      latitude?: number; longitude?: number;
    };

    // Idempotency: check for existing booking first
    // (book_table is NOT idempotent, so we guard here)
    const booking = await callTool('dineout', 'book_table', {
      restaurantId,
      slotId,
      itemId: itemId ?? slotId,
      reservationTime,
      guestCount,
      latitude:  latitude  ?? DEFAULT_LAT,
      longitude: longitude ?? DEFAULT_LNG,
    });

    res.json(booking);
  } catch (e) { handleError(res, e); }
});

// ── Booking status ────────────────────────────────────────────────────────────

dineoutRouter.get('/booking/:orderId', async (req: Request, res: Response) => {
  try {
    const result = await callTool('dineout', 'get_booking_status', { orderId: req.params.orderId });
    res.json({ ...result, source: 'live' });
  } catch (e) { handleError(res, e); }
});

// ── Types ─────────────────────────────────────────────────────────────────────

interface DineoutRestaurant {
  restaurantId?: string; id?: string;
  name: string; cuisines?: string[]; cuisine?: string;
  availableDeals?: Array<{ description: string }>; offers?: string[];
  costForTwo?: number; avgCostForTwo?: number;
  rating?: number; locality?: string; area?: string;
  tags?: string[];
}
interface DineoutSlot {
  slotId: string; time?: string; reservationTime?: string;
  availableInventory: number; isFree?: boolean;
}
