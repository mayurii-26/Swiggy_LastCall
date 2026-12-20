import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

TIME_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


class ListingBase(BaseModel):
    restaurant_id: int
    title: str = Field(..., min_length=3, max_length=160)
    description: str = ""
    category: str = Field(..., min_length=2, max_length=60)
    is_veg: bool = True
    original_price: float = Field(..., gt=0)
    discounted_price: float = Field(..., gt=0)
    quantity_total: int = Field(..., ge=1, le=500)
    weight_kg: float = Field(0.45, gt=0.05, le=20.0)
    pickup_start: str = "21:30"
    pickup_end: str = "23:15"
    is_surprise_bag: bool = False
    is_featured: bool = False
    is_available_now: bool = True
    is_otherwise_unsold_surplus: bool = True
    image_url: str = ""
    ingredients: str = ""
    allergens: str = ""
    preparation_info: str = ""

    @model_validator(mode="after")
    def validate_business_rules(self):
        if self.discounted_price >= self.original_price:
            raise ValueError("Discounted price must be less than original price")
        if not TIME_RE.match(self.pickup_start) or not TIME_RE.match(self.pickup_end):
            raise ValueError("Collection times must use HH:MM 24-hour format (e.g., 21:30)")
        if self.pickup_start == self.pickup_end:
            raise ValueError("Collection end time must differ from start time")
        return self


class ListingCreate(ListingBase):
    expires_in_minutes: Optional[int] = Field(120, ge=15, le=720)


class ListingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    is_veg: Optional[bool] = None
    original_price: Optional[float] = Field(None, gt=0)
    discounted_price: Optional[float] = Field(None, gt=0)
    quantity_remaining: Optional[int] = Field(None, ge=0, le=500)
    quantity_total: Optional[int] = Field(None, ge=1, le=500)
    weight_kg: Optional[float] = Field(None, gt=0.05, le=20.0)
    pickup_start: Optional[str] = None
    pickup_end: Optional[str] = None
    status: Optional[str] = None
    is_surprise_bag: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_available_now: Optional[bool] = None
    image_url: Optional[str] = None
    ingredients: Optional[str] = None
    allergens: Optional[str] = None
    preparation_info: Optional[str] = None


class ListingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    restaurant_id: int
    restaurant_name: str
    restaurant_zone: str
    restaurant_address: str
    restaurant_cuisine: str
    restaurant_rating: float
    restaurant_walk_minutes: int
    restaurant_closing_time: str
    restaurant_accent_color: str
    restaurant_is_active: bool
    title: str
    description: str
    category: str
    is_veg: bool
    original_price: float
    discounted_price: float
    discount_percent: int
    savings_amount: float
    quantity_total: int
    quantity_remaining: int
    weight_kg: float
    co2_saved_per_pack_kg: float
    pickup_start: str
    pickup_end: str
    expires_at: datetime
    status: str
    is_surprise_bag: bool
    is_featured: bool
    is_available_now: bool
    is_otherwise_unsold_surplus: bool
    image_url: str
    ingredients: str
    allergens: str
    preparation_info: str
    created_at: datetime
    updated_at: datetime
