// ============================================================
// Dineout Service
// Live:  Express server → Swiggy Dineout MCP (mcp.swiggy.com/dineout)
// Mock:  MOCK_DINEOUT_RESTAURANTS from /src/data/mock.js
//
// MCP tool mapping:
//   searchDineout        → search_restaurants_dineout
//   getDineoutRestaurant → get_restaurant_details
//   getDineoutSlots      → get_available_slots
//   bookDineout          → book_table
//   getBookingStatus     → get_booking_status
// ============================================================

import { MOCK_DINEOUT_RESTAURANTS } from '../data/mock.js';
import { apiFetch } from './api.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const fakeLatency = () => delay(300 + Math.random() * 300);

let _bookingCounter = 3000;
const _mockBookings = {};

// Default coordinates (Bangalore — override with user's area)
export const DEFAULT_COORDS = { lat: 12.9352, lng: 77.6245 };
let _coords = { ...DEFAULT_COORDS };

export function setCoords(lat, lng) {
  _coords = { lat, lng };
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function searchDineout({ area = '', cuisine = '', maxCost = Infinity } = {}) {
  const params = new URLSearchParams({ query: area || cuisine });
  params.set('lat', String(_coords.lat));
  params.set('lng', String(_coords.lng));

  const { data, ok } = await apiFetch(`/api/dineout/search?${params}`);

  if (ok && data?.restaurants) {
    return data.restaurants
      .filter(r => r.avgCostForTwo <= maxCost)
      .map(r => ({ ...r, _source: 'live', _coords: { lat: data.latitude, lng: data.longitude } }));
  }

  console.info('[dineoutService] falling back to mock');
  await fakeLatency();
  return MOCK_DINEOUT_RESTAURANTS.filter(r => {
    const matchesArea    = !area    || r.area.toLowerCase().includes(area.toLowerCase());
    const matchesCuisine = !cuisine || r.cuisine.toLowerCase().includes(cuisine.toLowerCase());
    return matchesArea && matchesCuisine && r.avgCostForTwo <= maxCost;
  }).map(r => ({ ...r, _source: 'mock' }));
}

export async function getDineoutRestaurant(restaurantId) {
  const params = new URLSearchParams({ lat: String(_coords.lat), lng: String(_coords.lng) });
  const { data, ok } = await apiFetch(`/api/dineout/${restaurantId}?${params}`);
  if (ok) return { ...data, _source: 'live' };

  await fakeLatency();
  return MOCK_DINEOUT_RESTAURANTS.find(r => r.id === restaurantId) || null;
}

export async function getDineoutSlots(restaurantId, date) {
  const params = new URLSearchParams({
    lat: String(_coords.lat), lng: String(_coords.lng),
    ...(date ? { date } : {}),
  });
  const { data, ok } = await apiFetch(`/api/dineout/${restaurantId}/slots?${params}`);
  if (ok && data?.slots) return data.slots;

  // Mock: return pre-defined slots
  const r = MOCK_DINEOUT_RESTAURANTS.find(r => r.id === restaurantId);
  return (r?.slots ?? []).map((time, i) => ({
    slotId: `slot_${restaurantId}_${i}`, time, available: 4, free: true,
  }));
}

export async function bookDineout({ restaurantId, slotId, slot, people, name = 'Rohan' }) {
  const { data, ok } = await apiFetch('/api/dineout/book', {
    method: 'POST',
    body: JSON.stringify({
      restaurantId,
      slotId:          slotId ?? slot,
      reservationTime: slot,
      guestCount:      people,
      latitude:        _coords.lat,
      longitude:       _coords.lng,
    }),
  });

  if (ok) {
    if (data.safeDemoMode) {
      const id = `DEMO_BK${Date.now()}`;
      return { id, restaurantId, slot, people, status: 'Confirmed', safeDemoMode: true };
    }
    return { ...data, _source: 'live' };
  }

  // Mock fallback
  await fakeLatency();
  const restaurant = MOCK_DINEOUT_RESTAURANTS.find(r => r.id === restaurantId);
  if (!restaurant) throw new Error('Restaurant not found');
  const id = `BK${++_bookingCounter}`;
  const booking = {
    id, restaurant, slot, people, name,
    status: 'Confirmed', bookedAt: Date.now(),
    estimatedCost: Math.round((restaurant.avgCostForTwo / 2) * people),
    _source: 'mock',
  };
  _mockBookings[id] = booking;
  return booking;
}

export async function getBookingStatus(orderId) {
  if (orderId.startsWith('BK') || orderId.startsWith('DEMO')) {
    return _mockBookings[orderId] ?? null;
  }
  const { data, ok } = await apiFetch(`/api/dineout/booking/${orderId}`);
  if (ok) return { ...data, _source: 'live' };
  return null;
}

export function getBooking(bookingId) {
  return _mockBookings[bookingId] || null;
}
