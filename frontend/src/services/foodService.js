// ============================================================
// Food Service
// Live:  Express server → Swiggy Food MCP (mcp.swiggy.com/food)
// Mock:  MOCK_DISHES from /src/data/mock.js
//
// MCP tool mapping:
//   searchFood      → search_restaurants + get_restaurant_menu / search_menu
//   addToCart       → update_food_cart
//   getFoodCart     → get_food_cart
//   removeFromCart  → update_food_cart (quantity 0)
//   clearFoodCart   → flush_food_cart
//   placeFoodOrder  → place_food_order
//   trackOrder      → track_food_order
// ============================================================

import { MOCK_DISHES } from '../data/mock.js';
import { apiFetch } from './api.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const fakeLatency = () => delay(300 + Math.random() * 300);

// ── Mock helpers ──────────────────────────────────────────────────────────────

function mockSearchFood({ query = '', maxPrice = Infinity, veg = null } = {}) {
  const q = query.toLowerCase();
  return MOCK_DISHES.filter((d) => {
    const matchesQuery =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.restaurant.toLowerCase().includes(q) ||
      d.cuisine.toLowerCase().includes(q);
    const matchesPrice = d.price <= maxPrice;
    const matchesVeg = veg === null || d.veg === veg;
    return matchesQuery && matchesPrice && matchesVeg;
  });
}

let _mockCart = [];
let _mockOrderCounter = 1000;
const _mockOrders = {};

// ── Public API ────────────────────────────────────────────────────────────────

export async function searchFood({ query = '', maxPrice = Infinity, veg = null } = {}) {
  const params = new URLSearchParams({ query });
  if (maxPrice !== Infinity) params.set('maxPrice', String(maxPrice));
  if (veg !== null) params.set('veg', String(veg));

  const { data, ok, unreachable, needsLogin } = await apiFetch(`/api/food/search?${params}`);

  if (ok && data?.dishes) {
    return data.dishes.map(d => ({ ...d, _source: 'live' }));
  }

  // Fallback
  console.info(`[foodService] searchFood falling back to mock (unreachable=${unreachable}, needsLogin=${needsLogin})`);
  await fakeLatency();
  return mockSearchFood({ query, maxPrice, veg }).map(d => ({ ...d, _source: 'mock' }));
}

export async function getFoodCart() {
  const { data, ok } = await apiFetch('/api/food/cart');
  if (ok) return data;

  await fakeLatency();
  return [..._mockCart];
}

export async function addToCart(dish, quantity = 1) {
  // Try live cart
  const { ok } = await apiFetch('/api/food/cart', {
    method: 'POST',
    body: JSON.stringify({
      restaurantId: dish.restaurantId ?? dish.id,
      restaurantName: dish.restaurant ?? dish.name,
      cartItems: [{ menu_item_id: dish.id, quantity }],
    }),
  });

  if (!ok) {
    // Mock cart
    const existing = _mockCart.find((i) => i.id === dish.id);
    if (existing) existing.quantity += quantity;
    else _mockCart.push({ ...dish, quantity });
  }

  // Always return a local cart for the UI (live cart is managed server-side)
  const existing = _mockCart.find((i) => i.id === dish.id);
  if (existing) existing.quantity = (existing.quantity ?? 1);
  else _mockCart.push({ ...dish, quantity });
  return [..._mockCart];
}

export async function removeFromCart(dishId) {
  await apiFetch('/api/food/cart', {
    method: 'POST',
    body: JSON.stringify({ cartItems: [{ menu_item_id: dishId, quantity: 0 }] }),
  });
  _mockCart = _mockCart.filter((i) => i.id !== dishId);
  return [..._mockCart];
}

export async function clearFoodCart() {
  await apiFetch('/api/food/cart', { method: 'DELETE' });
  _mockCart = [];
  return [];
}

export async function fetchCoupons() {
  const { data, ok } = await apiFetch('/api/food/coupons');
  if (ok) return data;
  return [];
}

export async function applyCoupon(couponCode) {
  const { data, ok } = await apiFetch('/api/food/coupons/apply', {
    method: 'POST', body: JSON.stringify({ couponCode }),
  });
  if (ok) return data;
  return null;
}

export async function placeFoodOrder(cart) {
  const { data, ok } = await apiFetch('/api/food/order', {
    method: 'POST',
    body: JSON.stringify({ cart }),
  });

  if (ok) {
    if (data.safeDemoMode) {
      // Safe demo mode — build a fake order ID so the UI can still navigate to tracking
      const id = `DEMO${Date.now()}`;
      return { id, items: cart, total: cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0), status: 'Placed', safeDemoMode: true };
    }
    _mockCart = [];
    return { ...data, _source: 'live' };
  }

  // Full mock fallback
  await fakeLatency();
  const id = `ORD${++_mockOrderCounter}`;
  const total = cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
  const order = { id, items: cart.map((i) => ({ ...i })), total, status: 'Placed', type: 'food', placedAt: Date.now(), _source: 'mock' };
  _mockOrders[id] = order;
  _mockCart = [];
  return order;
}

export async function trackOrder(orderId) {
  if (orderId.startsWith('DEMO')) {
    // Fake progress for demo orders
    return { orderId, status: 'Preparing', etaText: '~25 min', _source: 'demo' };
  }

  if (!orderId.startsWith('ORD')) {
    // Live order
    const { data, ok } = await apiFetch(`/api/food/order/${orderId}/track`);
    if (ok) return { ...data, _source: 'live' };
  }

  // Mock order
  const order = _mockOrders[orderId];
  if (!order) throw new Error('Order not found');
  const elapsed = (Date.now() - order.placedAt) / 1000;
  let status;
  if (elapsed < 10) status = 'Placed';
  else if (elapsed < 25) status = 'Preparing';
  else if (elapsed < 45) status = 'Out for delivery';
  else status = 'Delivered';
  _mockOrders[orderId].status = status;
  return { ...order, status, _source: 'mock' };
}

export function getOrder(orderId) {
  return _mockOrders[orderId] || null;
}
