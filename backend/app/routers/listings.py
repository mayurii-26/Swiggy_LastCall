from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Listing, Order, Restaurant
from app.schemas.listing import ListingCreate, ListingOut, ListingUpdate, TIME_RE
from app.services.serializers import serialize_listing

router = APIRouter(prefix="/api/listings", tags=["Listings"])


@router.get("", response_model=list[ListingOut])
def list_listings(
    restaurant_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    zone: Optional[str] = Query(None),
    veg_only: Optional[bool] = Query(None),
    active_only: bool = Query(False),
    available_now: Optional[bool] = Query(None),
    featured_only: bool = Query(False),
    surprise_only: bool = Query(False),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    deadline_minutes: Optional[int] = Query(None, ge=1),
    search: Optional[str] = Query(None),
    sort: Optional[str] = Query("discount"),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    query = db.query(Listing).options(joinedload(Listing.restaurant)).join(Restaurant)

    if restaurant_id is not None:
        query = query.filter(Listing.restaurant_id == restaurant_id)
    if category and category != "All":
        query = query.filter(Listing.category == category)
    if zone and zone != "All":
        query = query.filter(Restaurant.zone == zone)
    if veg_only is True:
        query = query.filter(Listing.is_veg.is_(True))
    elif veg_only is False:
        query = query.filter(Listing.is_veg.is_(False))
    if surprise_only:
        query = query.filter(Listing.is_surprise_bag.is_(True))
    if featured_only:
        query = query.filter(Listing.is_featured.is_(True))
    if available_now is True:
        query = query.filter(Listing.is_available_now.is_(True))
    if min_price is not None:
        query = query.filter(Listing.discounted_price >= min_price)
    if max_price is not None:
        query = query.filter(Listing.discounted_price <= max_price)
    if deadline_minutes is not None:
        query = query.filter(
            Listing.expires_at > now,
            Listing.expires_at <= now + timedelta(minutes=deadline_minutes),
        )
    if active_only:
        query = query.filter(
            Listing.status == "ACTIVE",
            Listing.quantity_remaining > 0,
            Listing.expires_at > now,
            Restaurant.is_active.is_(True),
        )
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Listing.title.ilike(pattern)
            | Listing.description.ilike(pattern)
            | Listing.ingredients.ilike(pattern)
            | Restaurant.name.ilike(pattern)
            | Restaurant.cuisine.ilike(pattern)
            | Listing.category.ilike(pattern)
        )

    listings = query.all()
    serialized = [serialize_listing(l) for l in listings]

    if sort == "discount":
        serialized.sort(key=lambda x: x.discount_percent, reverse=True)
    elif sort == "price_asc":
        serialized.sort(key=lambda x: x.discounted_price)
    elif sort == "price_desc":
        serialized.sort(key=lambda x: x.discounted_price, reverse=True)
    elif sort == "ending_soon":
        serialized.sort(key=lambda x: x.expires_at)
    elif sort == "newest":
        serialized.sort(key=lambda x: x.created_at, reverse=True)

    return serialized


@router.get("/{listing_id}", response_model=ListingOut)
def get_listing(listing_id: int, db: Session = Depends(get_db)):
    listing = (
        db.query(Listing)
        .options(joinedload(Listing.restaurant))
        .filter(Listing.id == listing_id)
        .first()
    )
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return serialize_listing(listing)


@router.post("", response_model=ListingOut, status_code=201)
def create_listing(payload: ListingCreate, db: Session = Depends(get_db)):
    restaurant = db.query(Restaurant).filter(Restaurant.id == payload.restaurant_id).first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    expires_at = datetime.utcnow() + timedelta(minutes=payload.expires_in_minutes or 120)
    listing = Listing(
        restaurant_id=payload.restaurant_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category,
        is_veg=payload.is_veg,
        original_price=payload.original_price,
        discounted_price=payload.discounted_price,
        quantity_total=payload.quantity_total,
        quantity_remaining=payload.quantity_total,
        weight_kg=payload.weight_kg,
        pickup_start=payload.pickup_start,
        pickup_end=payload.pickup_end,
        expires_at=expires_at,
        status="ACTIVE",
        is_surprise_bag=payload.is_surprise_bag,
        is_featured=payload.is_featured,
        is_available_now=payload.is_available_now,
        is_otherwise_unsold_surplus=payload.is_otherwise_unsold_surplus,
        image_url=payload.image_url.strip(),
        ingredients=payload.ingredients.strip(),
        allergens=payload.allergens.strip(),
        preparation_info=payload.preparation_info.strip(),
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    listing = (
        db.query(Listing)
        .options(joinedload(Listing.restaurant))
        .filter(Listing.id == listing.id)
        .first()
    )
    return serialize_listing(listing)


@router.patch("/{listing_id}", response_model=ListingOut)
def update_listing(listing_id: int, payload: ListingUpdate, db: Session = Depends(get_db)):
    listing = (
        db.query(Listing)
        .options(joinedload(Listing.restaurant))
        .filter(Listing.id == listing_id)
        .first()
    )
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    data = payload.model_dump(exclude_unset=True)
    new_orig = data.get("original_price", listing.original_price)
    new_disc = data.get("discounted_price", listing.discounted_price)
    if new_disc >= new_orig:
        raise HTTPException(
            status_code=400, detail="Discounted price must be less than original price"
        )

    new_start = data.get("pickup_start", listing.pickup_start)
    new_end = data.get("pickup_end", listing.pickup_end)
    if not TIME_RE.match(new_start) or not TIME_RE.match(new_end):
        raise HTTPException(
            status_code=400, detail="Collection times must use HH:MM 24-hour format"
        )
    if new_start == new_end:
        raise HTTPException(
            status_code=400, detail="Collection end time must differ from start time"
        )

    for field, value in data.items():
        if isinstance(value, str) and field in ("title", "description", "image_url", "ingredients", "allergens", "preparation_info"):
            value = value.strip()
        setattr(listing, field, value)

    if "quantity_remaining" in data:
        if listing.quantity_remaining > listing.quantity_total:
            listing.quantity_total = listing.quantity_remaining
        if listing.quantity_remaining == 0 and listing.status == "ACTIVE":
            listing.status = "SOLD_OUT"
        elif listing.quantity_remaining > 0 and listing.status == "SOLD_OUT":
            listing.status = "ACTIVE"

    if data.get("status") == "ACTIVE" and listing.quantity_remaining == 0:
        raise HTTPException(
            status_code=400, detail="Increase remaining quantity before reactivating a sold-out listing"
        )

    listing.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(listing)
    return serialize_listing(listing)


@router.delete("/{listing_id}")
def delete_listing(
    listing_id: int,
    deactivate_if_used: bool = Query(True),
    db: Session = Depends(get_db),
):
    listing = db.query(Listing).filter(Listing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    has_orders = db.query(Order).filter(Order.listing_id == listing_id).first() is not None
    if has_orders:
        if deactivate_if_used:
            listing.status = "PAUSED"
            listing.quantity_remaining = 0
            listing.is_available_now = False
            listing.updated_at = datetime.utcnow()
            db.commit()
            return {
                "action": "deactivated",
                "message": "Listing has reservation history, so it was safely deactivated (paused with 0 stock) to preserve audit records.",
            }
        raise HTTPException(
            status_code=409,
            detail="Listing has existing reservations and cannot be hard-deleted. Pause or deactivate it instead.",
        )

    db.delete(listing)
    db.commit()
    return {"action": "deleted", "message": "Listing permanently deleted."}
