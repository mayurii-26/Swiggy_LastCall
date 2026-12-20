from typing import Optional
from pydantic import BaseModel, Field


class IntelligenceInput(BaseModel):
    listing_id: Optional[int] = None
    title: str = "Custom Meal Batch"
    category: str = "Bowls & Meals"
    original_price: float = Field(..., gt=0)
    quantity_prepared: int = Field(..., ge=1, le=500)
    quantity_sold: int = Field(0, ge=0, le=500)
    remaining_quantity: int = Field(..., ge=0, le=500)
    minutes_until_deadline: int = Field(..., ge=1, le=720)


class IntelligenceRecommendation(BaseModel):
    listing_id: Optional[int] = None
    title: str
    category: str
    original_price: float
    quantity_prepared: int
    quantity_sold: int
    remaining_quantity: int
    minutes_until_deadline: int

    # Core outputs
    surplus_risk: str  # LOW | MODERATE | HIGH | CRITICAL
    expected_demand_category: str  # HIGH | MEDIUM | LOW
    historical_demand_note: str
    expected_regular_sales: int
    potential_surplus_quantity: int
    recommended_listing_quantity: int
    recommended_discount_percent: int
    recommended_discounted_price: float
    estimated_revenue_recovery: float
    recommended_release_time: str
    release_in_minutes: int
    collection_window_preserved: bool = True

    # Explanations
    summary: str
    reasoning_points: list[str]
    disclaimer: str
