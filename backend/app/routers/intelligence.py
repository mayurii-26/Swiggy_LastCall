from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Restaurant
from app.schemas.intelligence import IntelligenceInput, IntelligenceRecommendation
from app.services.intelligence_service import (
    compute_demo_category_demand,
    generate_recommendation,
    recommend_for_restaurant,
)

router = APIRouter(prefix="/api/intelligence", tags=["LastCall Intelligence"])


@router.post("/recommend", response_model=IntelligenceRecommendation)
def recommend_custom(payload: IntelligenceInput, db: Session = Depends(get_db)):
    category_stats = compute_demo_category_demand(db)
    return generate_recommendation(payload, category_stats)


@router.get("/partner/{restaurant_id}", response_model=list[IntelligenceRecommendation])
def recommend_partner_listings(restaurant_id: int, db: Session = Depends(get_db)):
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return recommend_for_restaurant(db, restaurant_id)
