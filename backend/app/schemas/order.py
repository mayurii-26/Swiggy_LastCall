from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class OrderCreate(BaseModel):
    user_id: int
    listing_id: int
    quantity: int = Field(1, ge=1, le=20)
    note: str = Field("", max_length=240)
    idempotency_key: Optional[str] = Field(None, max_length=80)


class OrderPaymentRequest(BaseModel):
    payment_method: str = Field("DEMO_UPI", pattern="^(DEMO_UPI|DEMO_CARD|DEMO_WALLET)$")
    simulate_failure: bool = False


class OrderCollectRequest(BaseModel):
    pickup_code: Optional[str] = None


class OrderVerifyRequest(BaseModel):
    token: Optional[str] = None
    reservation_ref: Optional[str] = None
    restaurant_id: Optional[int] = None
    dry_run: bool = False


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reservation_id: str
    pickup_code: str
    qr_token: str
    qr_payload: str
    user_id: int
    user_name: str
    user_campus_unit: Optional[str] = None
    listing_id: int
    listing_title: str
    listing_category: str
    is_veg: bool
    pickup_start: str
    pickup_end: str
    restaurant_id: int
    restaurant_name: str
    restaurant_zone: str
    restaurant_address: str
    quantity: int
    unit_price: float
    original_unit_price: float
    total_amount: float
    savings_amount: float
    weight_saved_kg: float
    co2_saved_kg: float
    status: str
    payment_status: str
    payment_method: Optional[str] = None
    payment_reference: Optional[str] = None
    note: str
    expires_at: datetime
    created_at: datetime
    paid_at: Optional[datetime] = None
    collected_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None


class VerifyOrderResponse(BaseModel):
    verified: bool
    message: str
    order: OrderOut
