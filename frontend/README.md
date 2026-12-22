# Runway — AI Food Budget Copilot

A mobile-first demo web app that turns a college student's monthly food budget into a daily allowance, a runway meter, and an AI meal planner.

---

## Run it

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

No backend needed. All data is mocked; state persists to `localStorage`.

---

## Folder structure

```
src/
  data/
    mock.js              — All mock dishes, groceries, restaurants, friends
  services/
    foodService.js       — Food search, cart, order, tracking (→ Swiggy Food MCP)
    instamartService.js  — Grocery search, cart, order (→ Swiggy Instamart MCP)
    dineoutService.js    — Restaurant search, booking (→ Swiggy Dineout MCP)
  context/
    AppContext.jsx       — Global state (useReducer + localStorage persistence)
  utils/
    budget.js            — Pure budget math: allowance, runway, treat fund, rescue
  screens/
    OnboardingScreen.jsx — 3-step first-launch flow
    HomeScreen.jsx       — Dashboard: runway meter, quick actions, recent orders
    PlannerScreen.jsx    — Chat-style AI meal planner
    ExploreScreen.jsx    — Groceries (Instamart) + Dineout booking + bill split
    WalletScreen.jsx     — Treat fund balance and history
    TrackingScreen.jsx   — Live order status stepper (timer-driven)
    RescueScreen.jsx     — Month-End Rescue Plan
    ProfileScreen.jsx    — Weekly insights chart + settings
  components/
    BottomNav.jsx        — 5-tab navigation
    CartSheet.jsx        — Bottom-sheet cart for food and grocery orders
    DemoControls.jsx     — Floating demo controls: jump to day, next day, reset
    RunwayMeter.jsx      — Animated progress bar (ahead/on-track/behind)
    SmartSwitchBanner.jsx — Instamart suggestion when budget is tight
    Toast.jsx            — Toast notifications
```

---

## Step 2: Swiggy MCP integration map

Each service file has comments marking where real MCP calls go. Summary:

| Function | File | Swiggy MCP server | Tool |
|---|---|---|---|
| `searchFood` | `foodService.js` | **Food** | `search_restaurants` / `get_menu` |
| `placeFoodOrder` | `foodService.js` | **Food** | `place_order` |
| `trackOrder` | `foodService.js` | **Food** | `track_order` |
| `searchInstamart` | `instamartService.js` | **Instamart** | `search_products` |
| `placeInstamartOrder` | `instamartService.js` | **Instamart** | `place_order` |
| `searchDineout` | `dineoutService.js` | **Dineout** | `search_restaurants` |
| `bookDineout` | `dineoutService.js` | **Dineout** | `book_table` |

Replace the mock-data implementations inside those functions with the corresponding MCP calls. Everything in `screens/` and `context/` stays unchanged.

---

## Demo flow (for video recording)

1. Launch → Onboarding (name: Rohan, budget: ₹4,500) → Start
2. Home dashboard: runway meter, allowance, quick actions
3. Open Planner → type "dinner under ₹150" → see 3 dish cards → Add → Place order
4. Tracking screen auto-advances every 5 seconds
5. Click **Demo** (bottom-right) → Jump to Day 22 → Smart Switch banner appears on Home
6. Demo → Simulate low budget → Rescue Plan alert on Home
7. Open Rescue Plan → Accept plan
8. Explore tab → Eat Out → Find restaurants → Pick Spice Garden → Select slot → Book → Split bill
9. Wallet tab → Treat fund
10. Demo → Next day → treat fund updates
11. Profile → Weekly chart + settings

---

## Assumptions

- `daysInMonth` is hardcoded to 30 for simplicity; Step 2 can pass the real calendar month length.
- Order tracking uses `Date.now()` relative timing; in production this would be a WebSocket or polling the MCP `track_order` tool.
- Bill split "send request" is simulated (toast only); Step 2 can integrate a payment/messaging API.
- Treat fund history is derived from a fixed formula for demo purposes; Step 2 can persist it properly per-day.
