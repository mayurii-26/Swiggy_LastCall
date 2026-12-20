# Swiggy MCP Inspection & Integration Assessment

**Date:** December 20, 2026  
**Project:** Swiggy LastCall – Campus Edition (Swiggy Food for Thought 2.0)

---

## 1. Environment Inspection Findings

- **Local MCP Servers Configured in This Session:**
  - `chrome_devtools`
  - `google-developer-knowledge`
  - **No Swiggy MCP server is installed or configured** locally or in the Agent Marketplace.
- **Credentials / Tokens Present:**
  - None. Zero Swiggy API keys, OAuth client secrets, or Bearer tokens exist in environment variables or the repository.

---

## 2. Official Public Swiggy Food MCP Specification (Verified via Docs)

Per Swiggy Builders Club public documentation (`https://github.com/Swiggy/swiggy-mcp-server-manifest` and `https://mcp.swiggy.com/builders/docs/index.md`):

- **Transport & Endpoint:** Streamable HTTP (JSON-RPC 2.0) at `POST https://mcp.swiggy.com/food`
- **Authentication:** **OAuth 2.1 + PKCE** user-authorized Bearer token passed in the `Authorization` header (obtained via interactive browser/OTP flow).
- **Documented Consumer Food Tools:**
  - Discovery: `search_restaurants`, `search_menu`, `get_restaurant_menu`
  - Addresses: `get_addresses`, `create_address`, `delete_address`
  - Cart & Offers: `get_food_cart`, `update_food_cart`, `flush_food_cart`, `fetch_food_coupons`, `apply_food_coupon`
  - Consumer order placement & delivery tracking (varies by manifest version)

> **Important:** Exact per-tool JSON input/output schemas require an authenticated `tools/list` call against the live remote endpoint.

---

## 3. Capability Fit vs. Swiggy LastCall Requirements

| LastCall Capability | Swiggy Food MCP Support | Notes |
| :--- | :--- | :--- |
| Restaurant & cuisine discovery | **Potential (Read-only)** | `search_restaurants` once OAuth 2.1 token is provided |
| Menu & regular price reference | **Potential (Read-only)** | `get_restaurant_menu`, `search_menu` |
| Merchant surplus inventory CRUD | **Not verified / Not available** | Consumer MCP does not expose merchant inventory write APIs |
| Custom student LastCall dynamic pricing | **Not verified / Not available** | Standard coupons only (`fetch_food_coupons` / `apply_food_coupon`) |
| Closing-hour collection windows & expiry | **Not verified / Not available** | Managed natively in LastCall FastAPI + SQLite backend |
| Non-PII QR pickup pass & verification | **Not verified / Not available** | Implemented natively in LastCall backend |
| Partner KPIs & waste-diversion analytics | **Not verified / Not available** | Implemented natively from SQLite records |

---

## 4. Integration Architecture Implemented

All MCP-specific logic is isolated in the backend (zero MCP code or tokens in the frontend):

- **Adapter:** `backend/app/services/swiggy_mcp_service.py`
  - Reads `SWIGGY_MCP_FOOD_URL` and `SWIGGY_MCP_BEARER_TOKEN` from backend environment variables only.
  - Sends JSON-RPC 2.0 requests only when a valid server-side Bearer token is provided.
  - Handles missing credentials, HTTP errors, timeouts, and invalid JSON gracefully.
  - Automatically falls back to clearly labelled local SQLite demo data (`source: "demo_fallback"`) so the working prototype is never blocked.
- **REST Endpoints:** `backend/app/routers/integrations.py`
  - `GET /api/integrations/swiggy-mcp/status`
  - `GET /api/integrations/swiggy-mcp/restaurants?query=...`
  - `GET /api/integrations/swiggy-mcp/restaurants/{restaurant_id}/menu`
- **Frontend Status Card:** Admin Overview displays live status fetched cleanly from `GET /api/integrations/swiggy-mcp/status` with loading, error, and clearly labelled **Demo Fallback** states.

---

## 5. Current Blocker & How to Enable Read-Only Live Mode Later

**Blocker:** No Swiggy MCP OAuth 2.1 + PKCE user Bearer token is available in this environment, and consumer Food MCP does not support merchant surplus inventory or QR pickup workflows.

To test read-only discovery against a real authorized account later (without committing secrets):

```powershell
# In backend/.env (gitignored — NEVER commit)
SWIGGY_MCP_FOOD_URL=https://mcp.swiggy.com/food
SWIGGY_MCP_BEARER_TOKEN=<your_oauth_2_1_bearer_token>
```

Restart FastAPI and check `GET http://127.0.0.1:8000/api/integrations/swiggy-mcp/status`.
