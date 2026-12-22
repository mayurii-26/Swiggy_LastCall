// ============================================================
// Instamart Service
// Live:  Express server → Swiggy Instamart MCP (mcp.swiggy.com/im)
// Mock:  MOCK_INSTAMART_ITEMS / RESCUE_BASKET from /src/data/mock.js
//
// MCP tool mapping:
//   searchInstamart       → search_products
//   getRescueBasket       → search_products (staples: eggs, bread, milk, banana, poha)
//   addToInstamartCart    → update_cart (whole-cart replace)
//   getInstamartCart      → get_cart
//   removeFromInstamartCart → update_cart (without item)
//   placeInstamartOrder   → checkout
// ============================================================

import { MOCK_INSTAMART_ITEMS, RESCUE_BASKET } from '../data/mock.js';
import { apiFetch } from './api.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const fakeLatency = () => delay(300 + Math.random() * 300);

let _imMockCart = [];
let _imOrderCounter = 2000;
const _imOrders = {};

// ── Helpers ───────────────────────────────────────────────────────────────────

function mockSearchIM({ query = '', maxPrice = Infinity } = {}) {
  const q = query.toLowerCase();
  return MOCK_INSTAMART_ITEMS.filter(item => {
    const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    const matchesPrice = item.price <= maxPrice;
    return matchesQuery && matchesPrice;
  });
}

/** Normalise a live Swiggy product to the shape screens expect */
function normProduct(p) {
  return {
    id:       p.spinId ?? p.id,
    spinId:   p.spinId,
    skuId:    p.skuId,
    name:     p.name,
    price:    p.price,
    unit:     p.unit ?? '',
    emoji:    '🛒',
    category: p.category ?? '',
    _source:  'live',
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function searchInstamart({ query = '', maxPrice = Infinity, category = null } = {}) {
  const params = new URLSearchParams({ query });
  if (maxPrice !== Infinity) params.set('maxPrice', String(maxPrice));

  const { data, ok } = await apiFetch(`/api/im/search?${params}`);

  if (ok && data?.products) {
    return data.products.map(normProduct);
  }

  console.info('[instamartService] falling back to mock');
  await fakeLatency();
  return mockSearchIM({ query, maxPrice }).map(i => ({ ...i, _source: 'mock' }));
}

export async function getRescueBasket() {
  // Search for staples
  const staples = ['eggs', 'bread', 'milk', 'banana', 'poha'];
  const results = [];
  for (const q of staples) {
    const items = await searchInstamart({ query: q });
    if (items.length) results.push(items[0]);
  }
  if (results.length >= 3) return results;

  // Fallback
  await fakeLatency();
  return RESCUE_BASKET.map(i => ({ ...i, _source: 'mock' }));
}

export async function getInstamartCart() {
  const { data, ok } = await apiFetch('/api/im/cart');
  if (ok) return data;
  await fakeLatency();
  return [..._imMockCart];
}

export async function addToInstamartCart(item, quantity = 1) {
  // Build full cart (update_cart replaces everything)
  const existing = _imMockCart.find(i => i.id === item.id || i.spinId === item.spinId);
  if (existing) existing.quantity += quantity;
  else _imMockCart.push({ ...item, quantity });

  if (item.spinId && item.skuId) {
    const liveItems = _imMockCart
      .filter(i => i.spinId && i.skuId)
      .map(i => ({ spinId: i.spinId, skuId: i.skuId, quantity: i.quantity }));

    await apiFetch('/api/im/cart', {
      method: 'POST', body: JSON.stringify({ items: liveItems }),
    });
  }

  return [..._imMockCart];
}

export async function removeFromInstamartCart(itemId) {
  _imMockCart = _imMockCart.filter(i => i.id !== itemId && i.spinId !== itemId);

  const liveItems = _imMockCart
    .filter(i => i.spinId && i.skuId)
    .map(i => ({ spinId: i.spinId, skuId: i.skuId, quantity: i.quantity }));

  await apiFetch('/api/im/cart', {
    method: 'POST', body: JSON.stringify({ items: liveItems }),
  });

  return [..._imMockCart];
}

export async function clearInstamartCart() {
  await apiFetch('/api/im/cart', { method: 'DELETE' });
  _imMockCart = [];
  return [];
}

export async function placeInstamartOrder(cart) {
  const { data, ok } = await apiFetch('/api/im/order', {
    method: 'POST', body: JSON.stringify({ cart }),
  });

  if (ok) {
    if (data.safeDemoMode) {
      const id = `DEMO_IM${Date.now()}`;
      return { id, items: cart, total: cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0), status: 'Placed', safeDemoMode: true };
    }
    _imMockCart = [];
    return { ...data, _source: 'live' };
  }

  // Mock fallback
  await fakeLatency();
  const id = `IM${++_imOrderCounter}`;
  const total = cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
  const order = { id, items: cart.map(i => ({ ...i })), total, status: 'Placed', type: 'instamart', placedAt: Date.now(), _source: 'mock' };
  _imOrders[id] = order;
  _imMockCart = [];
  return order;
}
