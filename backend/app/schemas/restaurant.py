from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class RestaurantBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    zone: str = Field(..., min_length=2, max_length=80)
    cuisine: str = Field(..., min_length=2, max_length=120)
    address: str = Field(..., min_length=4, max_length=240)
    rating: float = Field(4.3, ge=1.0, le=5.0)
    walk_minutes: int = Field(5, ge=1, le=60)
    closing_time: str = "23:30"
    accent_color: str = "#FC8019"


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = None
    zone: Optional[str] = None
    cuisine: Optional[str] = None
    closing_time: Optional[str] = None
    is_active: Optional[bool] = None


class RestaurantOut(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    active_listings_count: int = 0
    total_meals_rescued: int = 0
    revenue_recovered: float = 0.0
    food_saved_kg: float = 0.0
