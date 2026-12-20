from app.config import CO2_KG_PER_KG_FOOD
from app.models import Listing, Order, Restaurant, User
from app.schemas.auth import UserOut
from app.schemas.listing import ListingOut
from app.schemas.order import OrderOut


def serialize_user(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        campus_unit=user.campus_unit,
        restaurant_id=user.restaurant_id,
        restaurant_name=user.restaurant.name if user.restaurant else None,
        created_at=user.created_at,
    )


def serialize_listing(listing: Listing) -> ListingOut:
    r = listing.restaurant
    discount = 0
    if listing.original_price > 0:
        discount = round((1 - listing.discounted_price / listing.original_price) * 100)
    return ListingOut(
        id=listing.id,
        restaurant_id=listing.restaurant_id,
        restaurant_name=r.name,
        restaurant_zone=r.zone,
        restaurant_address=r.address,
        restaurant_cuisine=r.cuisine,
        restaurant_rating=r.rating,
        restaurant_walk_minutes=r.walk_minutes,
        restaurant_closing_time=r.closing_time,
        restaurant_accent_color=r.accent_color,
        restaurant_is_active=r.is_active,
        title=listing.title,
        description=listing.description,
        category=listing.category,
        is_veg=listing.is_veg,
        original_price=listing.original_price,
        discounted_price=listing.discounted_price,
        discount_percent=max(discount, 0),
        savings_amount=round(max(0.0, listing.original_price - listing.discounted_price), 2),
        quantity_total=listing.quantity_total,
        quantity_remaining=listing.quantity_remaining,
        weight_kg=listing.weight_kg,
        co2_saved_per_pack_kg=round(listing.weight_kg * CO2_KG_PER_KG_FOOD, 2),
        pickup_start=listing.pickup_start,
        pickup_end=listing.pickup_end,
        expires_at=listing.expires_at,
        status=listing.status,
        is_surprise_bag=listing.is_surprise_bag,
        is_featured=listing.is_featured,
        is_available_now=listing.is_available_now,
        is_otherwise_unsold_surplus=listing.is_otherwise_unsold_surplus,
        image_url=listing.image_url or "",
        ingredients=listing.ingredients or "",
        allergens=listing.allergens or "",
        preparation_info=listing.preparation_info or "",
        created_at=listing.created_at,
        updated_at=listing.updated_at,
    )


def serialize_order(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        reservation_id=order.reservation_id,
        pickup_code=order.pickup_code,
        qr_token=order.qr_token,
        qr_payload=f"lastcall://verify?t={order.qr_token}",
        user_id=order.user_id,
        user_name=order.user.name,
        user_campus_unit=order.user.campus_unit,
        listing_id=order.listing_id,
        listing_title=order.listing.title,
        listing_category=order.listing.category,
        is_veg=order.listing.is_veg,
        pickup_start=order.listing.pickup_start,
        pickup_end=order.listing.pickup_end,
        restaurant_id=order.restaurant_id,
        restaurant_name=order.restaurant.name,
        restaurant_zone=order.restaurant.zone,
        restaurant_address=order.restaurant.address,
        quantity=order.quantity,
        unit_price=order.unit_price,
        original_unit_price=order.original_unit_price,
        total_amount=order.total_amount,
        savings_amount=order.savings_amount,
        weight_saved_kg=order.weight_saved_kg,
        co2_saved_kg=order.co2_saved_kg,
        status=order.status,
        payment_status=order.payment_status,
        payment_method=order.payment_method,
        payment_reference=order.payment_reference,
        note=order.note,
        expires_at=order.expires_at,
        created_at=order.created_at,
        paid_at=order.paid_at,
        collected_at=order.collected_at,
        cancelled_at=order.cancelled_at,
    )


def restaurant_accent_for_zone(zone: str) -> str:
    return {
        "North Block": "#FC8019",
        "Hostel Ring": "#E11D48",
        "Academic Hub": "#0D9488",
        "Sports Complex": "#7C3AED",
    }.get(zone, "#FC8019")
