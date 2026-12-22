# Runway — AI Food Budget Copilot

> Step 2: Swiggy MCP integration (Food · Instamart · Dineout)

---

## Architecture

```
Browser (React + Vite)
  └─ /api/*  ──►  Express server (port 3001)
  └─ /auth/* ──►  Express server (OAuth 2.1 + PKCE)
                       └─► mcp.swiggy.com/food
                       └─► mcp.swiggy.com/im
                       └─► mcp.swiggy.com/dineout
```

Tokens never reach the browser. All Swiggy calls happen server-side.

---

## Setup

### 1. Frontend

```powershell
cd frontend
npm install
npm run dev        # → http://localhost:5173
```

### 2. Express MCP server (required for live data)

```powershell
cd server
npm install
copy .env.example .env   # Windows
npm run dev        # → http://localhost:3001
```

The frontend Vite config proxies `/api/*` and `/auth/*` to `localhost:3001` automatically, so no CORS issues.

### 3. Environment variables (`server/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | Express port |
| `USE_MOCK` | `false` | Bypass all MCP calls |
| `SAFE_DEMO_MODE` | `true` | Block real order placement |
| `SWIGGY_REDIRECT_URI` | `http://localhost:3001/auth/callback` | OAuth callback — whitelisted by Swiggy for `localhost` |
| `SWIGGY_FOOD_URL` | `https://mcp.swiggy.com/food` | Food MCP endpoint |
| `SWIGGY_IM_URL` | `https://mcp.swiggy.com/im` | Instamart MCP endpoint |
| `SWIGGY_DINEOUT_URL` | `https://mcp.swiggy.com/dineout` | Dineout MCP endpoint |
| `TOKEN_FILE` | `.tokens.json` | Where tokens are stored (gitignored) |

**Never commit `.env` or `.tokens.json`** — both are gitignored.

---

## How to log in (OAuth 2.1 + PKCE)

1. Start the server (`npm run dev` in `/server`)
2. Open the Runway frontend → **Profile tab**
3. Click **"Connect Swiggy account"**
4. A popup opens at `localhost:3001/auth/connect` → redirects to `mcp.swiggy.com/auth/authorize`
5. Enter your Swiggy phone number + OTP
6. The server exchanges the code for a token (5-day validity) and stores it in `.tokens.json`
7. The popup closes; the Profile card shows **"Live"**

Tokens auto-refresh before expiry. If a refresh fails, you'll see a "reconnect" prompt.

---

## Service-to-Tool Mapping

### Shared — Address resolution (Food MCP)

| Runway function | MCP server | Tool | Notes |
|---|---|---|---|
| `ensureAddresses()` | food | `get_addresses` | Called once, cached for session. Picks `defaultAddressId`, else "Home", else first. |

### Food (`mcp.swiggy.com/food`)

| Runway function | MCP tool(s) | Notes |
|---|---|---|
| `searchFood()` | `search_restaurants` → `get_restaurant_menu` / `search_menu` | Keeps only `OPEN` restaurants. Filters by price/veg in our code. Returns top 10 sorted cheap-first. |
| `addToCart()` | `update_food_cart` | Cart tied to one restaurant; switching flushes it. |
| `getFoodCart()` | `get_food_cart` | — |
| `clearFoodCart()` | `flush_food_cart` | — |
| `fetchCoupons()` | `fetch_food_coupons` | — |
| `applyCoupon()` | `apply_food_coupon` | — |
| `placeFoodOrder()` | `place_food_order` | Blocked in Safe Demo mode. Checks ₹1000 cap and active-order guard first. |
| `trackOrder()` | `track_food_order` | Polls every 10 s. Maps raw status to 4-step stepper. |

### Instamart (`mcp.swiggy.com/im`)

| Runway function | MCP tool(s) | Notes |
|---|---|---|
| `searchInstamart()` | `search_products` | Uses `variations` (spinId/skuId), not parent products. Only `isInStockAndAvailable`. |
| `getRescueBasket()` | `search_products` × 5 | Searches eggs, bread, milk, banana, poha. |
| `addToInstamartCart()` | `update_cart` | Sends full cart (replace semantics). |
| `getInstamartCart()` | `get_cart` | — |
| `clearInstamartCart()` | `clear_cart` | — |
| `placeInstamartOrder()` | `checkout` | Blocked in Safe Demo. Checks min ₹99 and unserviceable items. |

### Dineout (`mcp.swiggy.com/dineout`)

| Runway function | MCP tool(s) | Notes |
|---|---|---|
| `searchDineout()` | `search_restaurants_dineout` | Uses lat/lng (default: Bangalore Koramangala). |
| `getDineoutRestaurant()` | `get_restaurant_details` | — |
| `getDineoutSlots()` | `get_available_slots` | Only slots with `availableInventory > 0`. |
| `bookDineout()` | `book_table` | Blocked in Safe Demo. NOT idempotent. |
| `getBookingStatus()` | `get_booking_status` | — |

---

## Demo Controls (floating button, bottom-right)

| Control | What it does |
|---|---|
| **Jump to Day 5/12/22/25** | Load realistic budget presets |
| **Simulate low budget** | Trigger Month-End Rescue Plan |
| **Next day** | Advance day counter, add to treat fund |
| **Reset** | Clear all state, restart onboarding |
| **Live / Mock toggle** | Switch between real Swiggy data and mock fixtures |
| **Safe Demo mode** | ON (default) = blocks `place_food_order`, `checkout`, `book_table`. OFF = real orders. |
| **MCP Activity Log** | Shows every tool call with name, duration, and success/fail status |

---

## Safety rules

- **Safe Demo mode is ON by default.** Real orders require explicitly toggling it off in Demo Controls → Server tab.
- `place_food_order`, `checkout`, and `book_table` are **not idempotent** — the server checks for active orders before calling them.
- Cart total is capped at ₹1000 for Food orders.
- Instamart minimum is ₹99.
- Tokens stored in `.tokens.json` (chmod 600), never logged, never sent to the browser.
- Phone numbers are never logged.

---

## Test checklist

Run after completing OAuth login:

```powershell
cd server
npx tsx test-connection.ts
```

Expected output when connected:

```
1. Server health      ✅  connected: true
2. get_addresses      ✅  N address(es)
3. search_restaurants ✅  dishes returned  source: live
4. search_products    ✅  products returned  source: live
5. search_dineout     ✅  restaurants returned  source: live
6. MCP Activity log   ✅  N calls logged
```

If you see `source: mock` on steps 3–5, the token is missing or expired — reconnect in the Profile tab.

---

## Fallback behaviour

Every service function tries the Express server first. If:
- The server is unreachable (not started), or
- The token is missing/expired (`needsLogin: true`), or
- The MCP call fails

…the function silently falls back to mock data from `/src/data/mock.js`. A `_source: 'mock'` flag is set on each result so the UI can show a small **"Demo data"** badge.

---

## Assumptions

1. **Dineout coordinates** default to Bangalore (Koramangala: 12.9352, 77.6245). The frontend can call `setCoords(lat, lng)` from `dineoutService.js` to override.
2. **Cart state** is maintained both server-side (via MCP) and in a local JS array for instant UI updates. The source of truth for `toPay` is the server's `get_food_cart` response.
3. **Dynamic Client Registration** — if `POST /auth/register` fails, the server falls back to a fixed `client_id` of `runway-local-client`. Swiggy's DCR is transparent for `localhost` redirect URIs.
4. **Token refresh** — the server refreshes proactively when ≤ 60 s remain. If the refresh token itself expires (30-day sliding window), the user must log in again.
5. **Dineout booking** currently passes `itemId: slotId` as a fallback when no `itemId` is returned by `get_available_slots`. This may need adjustment based on the actual slot schema.
6. **Instamart `update_cart`** replaces the whole cart atomically. The local `_imMockCart` array mirrors it for instant UI response.
