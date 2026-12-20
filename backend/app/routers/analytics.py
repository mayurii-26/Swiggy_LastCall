from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Restaurant, User
from app.schemas.analytics import AdminAnalyticsOut, PartnerAnalyticsOut, StudentImpactOut
from app.services.analytics_service import (
    compute_admin_analytics,
    compute_partner_analytics,
    compute_student_impact,
)
from app.services.seed import seed_database

router = APIRouter(prefix="/api", tags=["Analytics & Admin"])


@router.get("/analytics/admin", response_model=AdminAnalyticsOut)
def admin_analytics(db: Session = Depends(get_db)):
    return compute_admin_analytics(db)


@router.get("/analytics/partner/{restaurant_id}", response_model=PartnerAnalyticsOut)
def partner_analytics(restaurant_id: int, db: Session = Depends(get_db)):
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return compute_partner_analytics(db, restaurant_id)


@router.get("/analytics/student/{user_id}", response_model=StudentImpactOut)
def student_impact(user_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    return compute_student_impact(db, user_id)


@router.post("/admin/reset-demo")
def reset_demo_data(db: Session = Depends(get_db)):
    counts = seed_database(db, force=True)
    return {"status": "reset_complete", "counts": counts}
