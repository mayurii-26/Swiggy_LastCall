from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.swiggy_mcp_service import swiggy_mcp_service

router = APIRouter(prefix="/api/integrations/swiggy-mcp", tags=["Swiggy MCP Integration"])


@router.get("/status")
def get_swiggy_mcp_status():
    """Returns honest connection status, documented tool names, and fallback mode."""
    return swiggy_mcp_service.get_status()


@router.get("/restaurants")
def discover_restaurants(
    query: str = Query("", max_length=100),
    db: Session = Depends(get_db),
):
    """Uses Swiggy Food MCP if configured & reachable; otherwise returns demo fallback."""
    return swiggy_mcp_service.discover_restaurants(db, query=query)


@router.get("/restaurants/{restaurant_id}/menu")
def get_restaurant_menu(
    restaurant_id: int,
    db: Session = Depends(get_db),
):
    """Uses Swiggy Food MCP if configured & reachable; otherwise returns demo fallback."""
    return swiggy_mcp_service.get_restaurant_menu(db, restaurant_id=restaurant_id)
