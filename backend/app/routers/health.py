from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import APP_ENV, APP_NAME
from app.database import get_db
from app.models import Listing, Order, Restaurant, User
from app.schemas.auth import HealthResponse

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return HealthResponse(
        status="ok",
        service=APP_NAME,
        environment=APP_ENV,
        database="sqlite_connected",
        timestamp=datetime.utcnow(),
        counts={
            "restaurants": db.query(Restaurant).count(),
            "users": db.query(User).count(),
            "listings": db.query(Listing).count(),
            "orders": db.query(Order).count(),
        },
    )
