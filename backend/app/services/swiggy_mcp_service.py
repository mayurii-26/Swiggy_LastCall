import json
import os
import urllib.error
import urllib.request
from typing import Any, Optional
from sqlalchemy.orm import Session

from app.models import Listing, Restaurant

DEFAULT_SWIGGY_FOOD_MCP_URL = "https://mcp.swiggy.com/food"

DOCUMENTED_FOOD_MCP_TOOLS = [
    {"name": "search_restaurants", "category": "Discovery", "lastcall_relevance": "Reference restaurant discovery"},
    {"name": "search_menu", "category": "Discovery", "lastcall_relevance": "Dish lookup across outlets"},
    {"name": "get_restaurant_menu", "category": "Discovery", "lastcall_relevance": "Reference menu & regular price lookup"},
    {"name": "get_addresses", "category": "Address", "lastcall_relevance": "Delivery address lookup (not pickup)"},
    {"name": "create_address", "category": "Address", "lastcall_relevance": "Not required for campus pickup"},
    {"name": "delete_address", "category": "Address", "lastcall_relevance": "Not required for campus pickup"},
    {"name": "get_food_cart", "category": "Cart", "lastcall_relevance": "Consumer cart read"},
    {"name": "update_food_cart", "category": "Cart", "lastcall_relevance": "Consumer cart mutation"},
    {"name": "flush_food_cart", "category": "Cart", "lastcall_relevance": "Clear consumer cart"},
    {"name": "fetch_food_coupons", "category": "Offers", "lastcall_relevance": "Consumer coupons (not merchant surplus)"},
    {"name": "apply_food_coupon", "category": "Offers", "lastcall_relevance": "Apply standard Swiggy coupon"},
]

UNSUPPORTED_LASTCALL_CAPABILITIES = [
    "Merchant-side surplus meal inventory creation or stock updates",
    "Custom campus-student dynamic LastCall discount pricing rules",
    "Time-limited closing-hour collection windows with expiry sweeps",
    "Non-PII QR pickup pass generation and partner counter handover verification",
    "Restaurant partner dashboard KPIs or waste-diversion sustainability flags",
]


class SwiggyMCPUnavailableError(RuntimeError):
    """Raised when the remote Swiggy Food MCP endpoint cannot be reached or lacks auth."""


class SwiggyMCPService:
    """Isolated backend adapter for Swiggy's remote Food MCP endpoint (JSON-RPC 2.0).

    Never reads or exposes tokens in frontend responses.
    Automatically falls back to clearly labelled SQLite demo data when unconfigured
    or unavailable so the core Swiggy LastCall prototype remains uninterrupted.
    """

    def __init__(self) -> None:
        self.endpoint_url = os.getenv("SWIGGY_MCP_FOOD_URL", DEFAULT_SWIGGY_FOOD_MCP_URL).strip()
        self.timeout_seconds = float(os.getenv("SWIGGY_MCP_TIMEOUT_SECONDS", "6.0"))

    def _get_bearer_token(self) -> str:
        # Read dynamically from backend env only; never hardcode or log tokens.
        return os.getenv("SWIGGY_MCP_BEARER_TOKEN", "").strip()

    def is_configured(self) -> bool:
        return bool(self._get_bearer_token())

    def _rpc_call(self, method: str, params: Optional[dict[str, Any]] = None) -> dict[str, Any]:
        token = self._get_bearer_token()
        if not token:
            raise SwiggyMCPUnavailableError(
                "SWIGGY_MCP_BEARER_TOKEN is not configured in the backend environment. "
                "Swiggy Food MCP requires an OAuth 2.1 + PKCE user Bearer token."
            )

        body = json.dumps(
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": method,
                "params": params or {},
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            self.endpoint_url,
            data=body,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json, text/event-stream",
                "Authorization": f"Bearer {token}",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=self.timeout_seconds) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                return json.loads(raw)
        except urllib.error.HTTPError as exc:
            raise SwiggyMCPUnavailableError(
                f"Swiggy Food MCP returned HTTP {exc.code}. Check OAuth 2.1 token validity."
            ) from exc
        except urllib.error.URLError as exc:
            raise SwiggyMCPUnavailableError(
                f"Could not reach Swiggy Food MCP endpoint: {exc.reason}"
            ) from exc
        except json.JSONDecodeError as exc:
            raise SwiggyMCPUnavailableError(
                "Received non-JSON response from Swiggy Food MCP endpoint."
            ) from exc

    def get_status(self) -> dict[str, Any]:
        configured = self.is_configured()
        live_ok = False
        live_error: Optional[str] = None
        verified_tools_count: Optional[int] = None

        if configured:
            try:
                res = self._rpc_call("tools/list")
                tools = res.get("result", {}).get("tools", [])
                live_ok = isinstance(tools, list)
                verified_tools_count = len(tools) if live_ok else None
            except SwiggyMCPUnavailableError as exc:
                live_error = str(exc)
        else:
            live_error = (
                "No Swiggy MCP server is configured in this environment and no OAuth 2.1 "
                "Bearer token (SWIGGY_MCP_BEARER_TOKEN) is present."
            )

        return {
            "server_name": "Swiggy Food MCP (remote Streamable HTTP)",
            "endpoint_url": self.endpoint_url,
            "auth_required": "OAuth 2.1 + PKCE (Bearer token; server-side only)",
            "configured": configured,
            "connected": live_ok,
            "mode": "live" if live_ok else "demo_fallback",
            "blocker": None if live_ok else live_error,
            "live_tools_count": verified_tools_count,
            "documented_tools": DOCUMENTED_FOOD_MCP_TOOLS,
            "unsupported_lastcall_capabilities": UNSUPPORTED_LASTCALL_CAPABILITIES,
            "note": (
                "Live Swiggy Food MCP is connected for read-only reference discovery."
                if live_ok
                else "Using clearly labelled SQLite demo fallback. Existing LastCall features are unaffected."
            ),
        }

    def discover_restaurants(self, db: Session, query: str = "") -> dict[str, Any]:
        """Attempt live Swiggy Food MCP restaurant discovery; fall back cleanly to demo data."""
        if self.is_configured():
            try:
                rpc = self._rpc_call(
                    "tools/call",
                    {
                        "name": "search_restaurants",
                        "arguments": {"query": query or "campus"},
                    },
                )
                return {
                    "source": "swiggy_mcp_live",
                    "fallback_used": False,
                    "fallback_reason": None,
                    "data": rpc.get("result"),
                }
            except SwiggyMCPUnavailableError as exc:
                reason = str(exc)
        else:
            reason = (
                "Swiggy Food MCP OAuth 2.1 token not configured in backend environment. "
                "Showing clearly labelled local SQLite demo restaurants."
            )

        q = query.strip().lower()
        rows = db.query(Restaurant).order_by(Restaurant.id.asc()).all()
        if q:
            rows = [
                r
                for r in rows
                if q in r.name.lower() or q in r.cuisine.lower() or q in r.zone.lower()
            ]

        return {
            "source": "demo_fallback",
            "fallback_used": True,
            "fallback_reason": reason,
            "restaurants": [
                {
                    "id": r.id,
                    "name": f"{r.name} (Demo)",
                    "zone": r.zone,
                    "cuisine": r.cuisine,
                    "address": r.address,
                    "rating": r.rating,
                    "is_active": r.is_active,
                    "data_origin": "sqlite_demo_seed",
                }
                for r in rows
            ],
        }

    def get_restaurant_menu(self, db: Session, restaurant_id: int) -> dict[str, Any]:
        """Attempt live Swiggy Food MCP menu lookup; fall back cleanly to demo SQLite menu."""
        if self.is_configured():
            try:
                rpc = self._rpc_call(
                    "tools/call",
                    {
                        "name": "get_restaurant_menu",
                        "arguments": {"restaurantId": str(restaurant_id)},
                    },
                )
                return {
                    "source": "swiggy_mcp_live",
                    "fallback_used": False,
                    "fallback_reason": None,
                    "data": rpc.get("result"),
                }
            except SwiggyMCPUnavailableError as exc:
                reason = str(exc)
        else:
            reason = (
                "Swiggy Food MCP OAuth 2.1 token not configured in backend environment. "
                "Showing local SQLite demo menu records."
            )

        items = (
            db.query(Listing)
            .filter(Listing.restaurant_id == restaurant_id)
            .order_by(Listing.id.asc())
            .all()
        )
        return {
            "source": "demo_fallback",
            "fallback_used": True,
            "fallback_reason": reason,
            "menu_items": [
                {
                    "id": l.id,
                    "title": l.title,
                    "category": l.category,
                    "is_veg": l.is_veg,
                    "regular_price": l.original_price,
                    "lastcall_demo_price": l.discounted_price,
                    "data_origin": "sqlite_demo_seed",
                }
                for l in items
            ],
        }


swiggy_mcp_service = SwiggyMCPService()
