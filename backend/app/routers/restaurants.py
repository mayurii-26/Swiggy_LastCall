from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Listing, Order, Restaurant
from app.schemas.restaurant import RestaurantCreate, RestaurantOut, RestaurantUpdate
from app.services.serializers import restaurant_accent_for_zone

router = APIRouter(prefix="/api/restaurants", tags=["Restaurants"])


def _enrich_restaurant(db: Session, r: Restaurant) -> RestaurantOut:
    active_listings = (
        db.query(Listing)
        .filter(
            Listing.restaurant_id == r.id,
            Listing.status == "ACTIVE",
            Listing.quantity_remaining > 0,
        )
        .count()
    )
    valid_orders = (
        db.query(Order)
        .filter(Order.restaurant_id == r.id, Order.status.notin_(["CANCELLED", "EXPIRED"]))
        .all()
    )
    return RestaurantOut(
        id=r.id,
        name=r.name,
        zone=r.zone,
        cuisine=r.cuisine,
        address=r.address,
        rating=r.rating,
        walk_minutes=r.walk_minutes,
        closing_time=r.closing_time,
        accent_color=r.accent_color,
        is_active=r.is_active,
        created_at=r.created_at,
        active_listings_count=active_listings,
        total_meals_rescued=sum(o.quantity for o in valid_orders),
        revenue_recovered=round(sum(o.total_amount for o in valid_orders), 2),
        food_saved_kg=round(sum(o.weight_saved_kg for o in valid_orders), 2),
    )


@router.get("", response_model=list[RestaurantOut])
def list_restaurants(db: Session = Depends(get_db)):
    restaurants = db.query(Restaurant).order_by(Restaurant.id.asc()).all()
    return [_enrich_restaurant(db, r) for r in restaurants]


@router.get("/{restaurant_id}", response_model=RestaurantOut)
def get_restaurant(restaurant_id: int, db: Session = Depends(get_db)):
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return _enrich_restaurant(db, r)


@router.post("", response_model=RestaurantOut, status_code=201)
def create_restaurant(payload: RestaurantCreate, db: Session = Depends(get_db)):
    existing = db.query(Restaurant).filter(Restaurant.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Restaurant with this name already exists")
    r = Restaurant(
        name=payload.name,
        zone=payload.zone,
        cuisine=payload.cuisine,
        address=payload.address,
        rating=payload.rating,
        walk_minutes=payload.walk_minutes,
        closing_time=payload.closing_time,
        accent_color=payload.accent_color or restaurant_accent_for_zone(payload.zone),
        is_active=True,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return _enrich_restaurant(db, r)


@router.patch("/{restaurant_id}", response_model=RestaurantOut)
def update_restaurant(restaurant_id: int, payload: RestaurantUpdate, db: Session = Depends(get_db)):
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(r, field, value)
    db.commit()
    db.refresh(r)
    return _enrich_restaurant(db, r)
