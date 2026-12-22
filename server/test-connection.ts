/**
 * test-connection.ts
 * ──────────────────────────────────────────────────────────
 * Quick smoke test to confirm:
 *   1. The Express server is reachable
 *   2. get_addresses returns data (confirms token + MCP connection)
 *   3. search_restaurants returns open results
 *
 * Run AFTER starting the server and completing OAuth login:
 *   npx tsx test-connection.ts
 * ──────────────────────────────────────────────────────────
 */

import 'dotenv/config';

const BASE = `http://localhost:${process.env.PORT ?? 3001}`;

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(10_000) });
  const data = await res.json();
  return { status: res.status, data };
}

async function main() {
  console.log('\n🛫  Runway MCP Connection Test\n');

  // ── 1. Server health ──────────────────────────────────────────────────────
  console.log('1. Server health…');
  try {
    const { data } = await get('/health');
    const icon = data.ok ? '✅' : '❌';
    console.log(`   ${icon} ok=${data.ok}  mock=${data.useMock}  safeDemo=${data.safeDemoMode}`);
    console.log(`   Swiggy connected: ${data.swiggy?.connected ?? false}`);
    if (!data.swiggy?.connected) {
      console.log('\n   ⚠️  Not connected to Swiggy. Complete OAuth login first:');
      console.log(`   Open in browser → ${BASE}/auth/connect\n`);
    }
  } catch (e) {
    console.log(`   ❌ Server not reachable. Start it with: cd server && npm run dev`);
    process.exit(1);
  }

  // ── 2. Addresses ─────────────────────────────────────────────────────────
  console.log('\n2. get_addresses (Food MCP)…');
  try {
    const { status, data } = await get('/api/food/addresses');
    if (status === 401) {
      console.log('   ⚠️  Not authenticated. Login at /auth/connect first.');
    } else if (status === 200) {
      const count = data.addresses?.length ?? 0;
      console.log(`   ✅ ${count} address(es) returned. Default ID: ${data.defaultId ?? 'none'}`);
      data.addresses?.slice(0, 2).forEach((a: { id: string; label?: string; city?: string }) =>
        console.log(`      - [${a.id}] ${a.label ?? 'Address'} (${a.city ?? '?'})`)
      );
    } else {
      console.log(`   ❌ HTTP ${status}: ${JSON.stringify(data).slice(0, 120)}`);
    }
  } catch (e) {
    console.log(`   ❌ ${e instanceof Error ? e.message : e}`);
  }

  // ── 3. Search restaurants ─────────────────────────────────────────────────
  console.log('\n3. search_restaurants (Food MCP)…');
  try {
    const { status, data } = await get('/api/food/search?query=biryani&maxPrice=200');
    if (status === 200) {
      const dishes = data.dishes ?? [];
      const src = data.source ?? '?';
      console.log(`   ✅ ${dishes.length} dish(es) returned (source: ${src})`);
      dishes.slice(0, 3).forEach((d: { name: string; restaurant: string; price: number; veg: boolean }) =>
        console.log(`      - ${d.name} @ ${d.restaurant} ₹${d.price} ${d.veg ? '🥗' : '🍗'}`)
      );
    } else {
      console.log(`   ❌ HTTP ${status}: ${JSON.stringify(data).slice(0, 120)}`);
    }
  } catch (e) {
    console.log(`   ❌ ${e instanceof Error ? e.message : e}`);
  }

  // ── 4. Instamart search ───────────────────────────────────────────────────
  console.log('\n4. search_products (Instamart MCP)…');
  try {
    const { status, data } = await get('/api/im/search?query=eggs');
    if (status === 200) {
      const products = data.products ?? [];
      console.log(`   ✅ ${products.length} product(s) returned (source: ${data.source ?? '?'})`);
      products.slice(0, 2).forEach((p: { name: string; price: number; unit: string }) =>
        console.log(`      - ${p.name} ₹${p.price} (${p.unit})`)
      );
    } else {
      console.log(`   ❌ HTTP ${status}: ${JSON.stringify(data).slice(0, 120)}`);
    }
  } catch (e) {
    console.log(`   ❌ ${e instanceof Error ? e.message : e}`);
  }

  // ── 5. Dineout search ─────────────────────────────────────────────────────
  console.log('\n5. search_restaurants_dineout (Dineout MCP)…');
  try {
    const { status, data } = await get('/api/dineout/search?query=biryani');
    if (status === 200) {
      const restaurants = data.restaurants ?? [];
      console.log(`   ✅ ${restaurants.length} restaurant(s) returned (source: ${data.source ?? '?'})`);
      restaurants.slice(0, 2).forEach((r: { name: string; cuisine: string; avgCostForTwo: number }) =>
        console.log(`      - ${r.name} (${r.cuisine}) ₹${r.avgCostForTwo}/2`)
      );
    } else {
      console.log(`   ❌ HTTP ${status}: ${JSON.stringify(data).slice(0, 120)}`);
    }
  } catch (e) {
    console.log(`   ❌ ${e instanceof Error ? e.message : e}`);
  }

  // ── 6. MCP Activity log ───────────────────────────────────────────────────
  console.log('\n6. MCP Activity log…');
  try {
    const { data } = await get('/api/activity');
    const entries = Array.isArray(data) ? data : [];
    if (entries.length === 0) {
      console.log('   ℹ️  No MCP calls logged yet.');
    } else {
      console.log(`   ✅ ${entries.length} call(s) logged:`);
      entries.slice(0, 5).forEach((e: { tool: string; duration: number; success: boolean }) =>
        console.log(`      ${e.success ? '✓' : '✗'} ${e.tool}  (${e.duration}ms)`)
      );
    }
  } catch (e) {
    console.log(`   ❌ ${e instanceof Error ? e.message : e}`);
  }

  console.log('\n──────────────────────────────────────────────────');
  console.log('Test complete. If steps 2-5 show ✅ with source:"live", MCP is working.\n');
}

main().catch(console.error);
