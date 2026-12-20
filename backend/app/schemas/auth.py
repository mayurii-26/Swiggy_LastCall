from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    service: str
    environment: str
    database: str
    timestamp: datetime
    counts: dict[str, int]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    campus_unit: Optional[str] = None
    restaurant_id: Optional[int] = None
    restaurant_name: Optional[str] = None
    created_at: datetime


class DemoLoginRequest(BaseModel):
    user_id: Optional[int] = None
    role: Optional[str] = None
