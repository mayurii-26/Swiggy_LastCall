# Swiggy LastCall – Campus Edition

A full-stack campus surplus food marketplace built for the **Swiggy Food for Thought 2.0** competition. Nearby campus kitchens list freshly prepared, time-limited surplus meals before closing time, students reserve meals with simulated checkout and receive a non-PII QR Pickup Pass, restaurant partners verify pickups with single-handover safeguards, and admins track exact commercial recovery and surplus diversion metrics.

> **Prototype Transparency:** This application uses seeded sample restaurant, listing, and order records stored locally in SQLite. Checkout payments are simulated (no real payment gateway or charge), **LastCall Intelligence** is a deterministic rule-based Python engine (not a trained production AI/ML model), and the **Swiggy Food MCP** adapter runs in graceful fallback mode unless a valid OAuth 2.1 + PKCE token is supplied on the backend.

---

## Core Highlights

- **Student Marketplace**
  - Browse **Featured LastCall Deals** and **Available Meals** with automatic hiding of paused, sold-out, and expired listings.
  - Filter by **Search**, **Category**, **Restaurant**, **Price Range**, **Pickup Deadline**, **Vegetarian / Non-Vegetarian**, **Available Now**, and **Sort**.
  - Meal detail modal fetched live from FastAPI (`GET /api/listings/{id}`) showing ingredients, allergen warnings, preparation details, restaurant address, collection window countdown, and stock-bounded quantity selector.
  - **My Reservations** across all 5 states: *Active*, *Ready for Pickup*, *Collected*, *Cancelled*, and *Expired*.
- **End-to-End Reservation, Simulated Checkout & QR Pickup Pass**
  - Atomic conditional SQL `UPDATE`s prevent overselling and negative inventory under concurrent requests.
  - Idempotency key deduplication prevents duplicate reservations from double-clicks or retries.
  - Clearly labelled **Checkout** supporting simulated `UPI`, `Card`, and `Campus Wallet` (plus a toggle to simulate declined payments).
  - Offline SVG **QR Pickup Pass** (`qrcode.react`) encoding only a non-PII verification URI (`lastcall://verify?t=<qr_token>`) alongside Reservation ID (`RES-LC-XXXX`) and short manual pickup code (`LC-XXXX`).
- **Restaurant Partner Dashboard**
  - **Overview:** 6 live KPIs (*Active Listings*, *Meals Available*, *Reservations Received*, *Completed Pickups*, *Revenue Recovered*, *Inventory Remaining*) plus 7-day revenue recovery chart.
  - **Manage Listings:** Create, edit, pause/resume, inline stock adjustment (`−/+`), and safe delete/deactivate (preserves historical records when reservations exist). Includes automatic discount calculation and strict backend validation of prices, quantities, and collection times.
  - **Reservations & Verification:** Counter terminal supporting both **QR Token verification** and **Manual Reservation ID fallback**, `dry_run` preview, outlet-match checks, deadline enforcement, and atomic single-pickup lock (rejects duplicate collection with `409 Conflict` in IST).
- **LastCall Intelligence (Rule-Based Assistant)**
  - Transparent Python rule engine using original price, prepared/sold/remaining stock, minutes until safe deadline, category perishability, and seeded historical demand.
  - Outputs surplus risk (`CRITICAL` | `HIGH` | `MODERATE` | `LOW`), recommended quantity (never exceeds actual available stock), suggested discount & price, release timing (never extends safe collection deadline), plain-English reasoning, and one-click **Apply Recommendation** prefill into the listing form.
  - Includes an interactive **What-If Surplus Simulator**.
- **Admin Operations & Analytics Dashboard**
  - Exact live SQLite KPIs with visible methodology definitions, 7 responsive **Recharts** visualizations, searchable **Restaurants**, **Listings** (with surplus vs. promo classification filter), and **Reservations** tables, outlet pause/activate toggle, **Swiggy Food MCP Adapter Status** card, and one-click **Reset Demo DB**.

---

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS v4, Lucide React, Recharts, `qrcode.react`
- **Backend:** Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.x, Uvicorn, `python-dotenv`
- **Database:** SQLite (`backend/lastcall.db`, auto-initialized and seeded on startup)

---

## Project Structure

```text
Swiggy_LastCall/
├── .gitignore
├── README.md
├── SWIGGY_MCP_ASSESSMENT.md        # Swiggy Food MCP inspection, blockers & limits
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py                 # FastAPI entrypoint, CORS, lifespan seed
│       ├── config.py               # Environment configuration
│       ├── database.py             # SQLAlchemy engine, PRAGMA foreign_keys, session
│       ├── models/                 # User, Restaurant, Listing, Order ORM models
│       ├── schemas/                # Pydantic v2 request/response schemas & validation
│       ├── routers/                # health, auth, restaurants, listings, orders,
│       │                           # analytics, intelligence, integrations
│       └── services/
│           ├── seed.py             # Seeded sample campus restaurants, meals & orders
│           ├── serializers.py      # Shared ORM → schema mappers
│           ├── analytics_service.py# Exact KPI, trend, conversion & inventory metrics
│           ├── intelligence_service.py # Rule-based surplus & pricing engine
│           └── swiggy_mcp_service.py   # Isolated Swiggy Food MCP adapter + fallback
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx                 # Hash-synced routing, health check & role state
        ├── index.css               # Design tokens (Swiggy orange + warm neutrals)
        ├── types/index.ts          # Shared TypeScript interfaces
        ├── lib/
        │   ├── api.ts              # Typed REST API client
        │   ├── format.ts           # INR, countdown, relative date & label cleaner
        │   ├── foodImages.ts       # Curated food photography with graceful fallback
        │   └── navigation.ts       # Campuses, role metadata & navigation items
        ├── components/
        │   ├── ui/                 # Button, Card, StatCard, PageHeader, FoodImage, States
        │   ├── layout/             # AppShell, SearchModal (⌘K/Ctrl+K), NotificationPopover
        │   ├── DealCard.tsx
        │   ├── MealDetailModal.tsx # 3-step Meal → Checkout → Pickup Pass flow
        │   ├── DemoCheckoutPanel.tsx # Simulated checkout with payment failure toggle
        │   ├── QRPickupPassModal.tsx # Offline SVG QR pass (non-PII token)
        │   ├── ListingFormModal.tsx  # Full create/edit modal + intelligence prefill
        │   ├── StatusBadge.tsx
        │   └── Toast.tsx
        └── pages/
            ├── student/            # DiscoverPage, MyReservationsPage, HowItWorksPage
            ├── partner/            # PartnerWorkspace, Overview, ManageListings,
            │                       # Reservations & Verification, LastCallIntelligence
            └── admin/              # AdminWorkspace, Overview, Restaurants,
                                    # Listings, Reservations, Analytics
```

---

## Local Setup & Startup (Two Terminals)

### 1. Backend (FastAPI + SQLite)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- **API Base URL:** `http://127.0.0.1:8000`
- **Health Endpoint:** `http://127.0.0.1:8000/api/health`
- **Swagger / OpenAPI Docs:** `http://127.0.0.1:8000/docs`
- **MCP Adapter Status:** `http://127.0.0.1:8000/api/integrations/swiggy-mcp/status`

*(If you hit `[WinError 10013]` on Windows, another process is already bound to port `8000`. Stop the existing process or pass `--port 8001` and set `VITE_API_BASE_URL=http://127.0.0.1:8001` in `frontend/.env`.)*

### 2. Frontend (React + Vite)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- **App URL:** `http://localhost:5173`

### Production Build Check

```powershell
cd frontend
npm run build
```

---

## Environment Variables

Copy the example files if you want to customize settings (never commit `.env` files):

**`backend/.env.example`**
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./lastcall.db` | SQLAlchemy SQLite connection string |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `CO2_KG_PER_KG_FOOD` | `2.5` | Conservative CO₂e factor per kg of rescued surplus food |
| `SWIGGY_MCP_FOOD_URL` | `https://mcp.swiggy.com/food` | Remote Swiggy Food MCP endpoint |
| `SWIGGY_MCP_BEARER_TOKEN` | *(empty)* | Optional server-side OAuth 2.1 + PKCE token (never exposed to frontend) |
| `SWIGGY_MCP_TIMEOUT_SECONDS` | `6.0` | Remote MCP request timeout |

**`frontend/.env.example`**
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | FastAPI backend base URL |

---

## Roles & Accounts (Instant Role Switching)

Switch between **Student**, **Restaurant Partner**, and **Admin** anytime using the top header role switcher (or the mobile navigation drawer), and change specific users from the profile menu:

| Role | Account | Outlet / Unit |
| :--- | :--- | :--- |
| **Student** | Aarav Sharma | Hostel 4 • B.Tech CSE |
| **Student** | Priya Nair | Hostel 7 • M.Des |
| **Restaurant Partner** | Rohan Verma | The Midnight Wok *(outlet switcher available for all 6 kitchens)* |
| **Restaurant Partner** | Meera Krishnan | Oven & Crumb Campus Bakery |
| **Admin** | Ananya Iyer | Campus Sustainability & Ops Lead |

---

## Metric Definitions (Admin Dashboard)

All metrics are computed strictly from SQLite records:

- **Gross Reservation Value:** Total discounted value of confirmed & paid reservations (`status IN ('CONFIRMED', 'COLLECTED')` and `payment_status = 'PAID_DEMO'`).
- **Revenue Recovered:** Actual discounted value of **completed pickups only** (`status = 'COLLECTED'`).
- **Student Savings:** Original price minus LastCall price summed strictly across **completed pickups** (`status = 'COLLECTED'`).
- **Estimated Surplus Meals Diverted:** Only counts **collected** meals explicitly flagged as otherwise-unsold closing surplus (`is_otherwise_unsold_surplus = true`). Regular promotional discounts are excluded so waste diversion is never overstated.
- **Reservation-to-Pickup Conversion:** Completed pickups divided by eligible reservations (`COLLECTED + CONFIRMED + CANCELLED + EXPIRED`).

---

## REST API Summary

| Group | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth (Role Switching)** | `GET /api/auth/demo-users`, `POST /api/auth/demo-login` |
| **Restaurants** | `GET /api/restaurants`, `GET /api/restaurants/{id}`, `POST /api/restaurants`, `PATCH /api/restaurants/{id}` |
| **Listings** | `GET /api/listings` (filters: `active_only`, `available_now`, `featured_only`, `category`, `restaurant_id`, `veg_only`, `min_price`, `max_price`, `deadline_minutes`, `search`, `sort`), `GET /api/listings/{id}`, `POST /api/listings`, `PATCH /api/listings/{id}`, `DELETE /api/listings/{id}` |
| **Orders & Verification** | `GET /api/orders`, `GET /api/orders/{id}`, `POST /api/orders`, `POST /api/orders/{id}/pay`, `POST /api/orders/verify`, `POST /api/orders/{id}/collect`, `POST /api/orders/{id}/cancel` |
| **Analytics & Admin** | `GET /api/analytics/admin`, `GET /api/analytics/partner/{restaurant_id}`, `GET /api/analytics/student/{user_id}`, `POST /api/admin/reset-demo` |
| **LastCall Intelligence** | `GET /api/intelligence/partner/{restaurant_id}`, `POST /api/intelligence/recommend` |
| **Swiggy MCP Adapter** | `GET /api/integrations/swiggy-mcp/status`, `GET /api/integrations/swiggy-mcp/restaurants`, `GET /api/integrations/swiggy-mcp/restaurants/{restaurant_id}/menu` |

---

## Quick Presentation Walkthrough (~3 Minutes)

1. **Student — Discover & Reserve:** Filter meals → open a meal detail modal to show ingredients, allergens, and collection window → **Reserve Meal** → complete simulated **Checkout** → inspect the non-PII **QR Pickup Pass** & copy the token/Reservation ID → confirm it persists in **My Reservations**.
2. **Restaurant Partner — Verify Pickup:** Switch to **Restaurant Partner** → inspect the 6 live KPIs → open **Reservations** → use **Quick Verify** (or paste the QR token / enter Reservation ID) → **Confirm Handover** → attempt to verify the same reservation again to demonstrate `409 Conflict` duplicate-pickup rejection.
3. **LastCall Intelligence:** Open **LastCall Intelligence** → inspect risk badges, current-vs-suggested pricing, and rule reasoning → click **Apply Recommendation** to prefill the listing form without extending the safe deadline.
4. **Admin — Impact & Analytics:** Switch to **Admin** → confirm revenue, student savings, and surplus diversion updated accurately → open **Analytics** for all 7 Recharts views → check the **Swiggy Food MCP Adapter Status** card. *(Use **Reset Demo DB** in Analytics anytime to restore the initial seeded dataset.)*

---

## Known Limitations & Swiggy MCP Status

- **Swiggy Food MCP (`POST https://mcp.swiggy.com/food`):** Requires an OAuth 2.1 + PKCE user Bearer token and covers consumer discovery/menu/cart/order operations rather than merchant surplus inventory, custom student discounts, or QR pickup verification. Full details live in [SWIGGY_MCP_ASSESSMENT.md](SWIGGY_MCP_ASSESSMENT.md).
- **QR Scanning:** Pickup verification supports QR token paste/Quick Verify and manual Reservation ID fallback rather than live webcam decoding (`getUserMedia`).
- **Campus Selector:** Updates the selected campus display context across the shared seeded dataset.
- **Simulated Payments:** No external payment gateway is connected; all checkout transactions are simulated locally in SQLite.
