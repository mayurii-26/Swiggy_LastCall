from datetime import datetime, timedelta
from collections import defaultdict
from sqlalchemy.orm import Session, joinedload

from app.models import Listing, Order, Restaurant
from app.routers.orders import expire_overdue_orders
from app.schemas.analytics import (
    AdminAnalyticsOut,
    CategoryBreakdownPoint,
    DailyTrendPoint,
    OutcomeSlice,
    PartnerAnalyticsOut,
    RestaurantLeaderboardItem,
    StudentImpactOut,
)


def _build_daily_trend(orders: list[Order], days: int = 7) -> list[DailyTrendPoint]:
    today = datetime.utcnow().date()
    buckets = {}
    for offset in range(days - 1, -1, -1):
        d = today - timedelta(days=offset)
        buckets[d] = {
            "reservations": 0,
            "completed_pickups": 0,
            "meals": 0,
            "revenue": 0.0,
            "savings": 0.0,
            "food_kg": 0.0,
            "co2_kg": 0.0,
        }

    for o in orders:
        od = o.created_at.date()
        if od not in buckets:
            continue
        buckets[od]["reservations"] += 1
        if o.status == "COLLECTED":
            buckets[od]["completed_pickups"] += 1
            buckets[od]["meals"] += o.quantity
            buckets[od]["revenue"] += o.total_amount
            buckets[od]["savings"] += o.savings_amount
            buckets[od]["food_kg"] += o.weight_saved_kg
            buckets[od]["co2_kg"] += o.co2_saved_kg

    trend = []
    for d in sorted(buckets.keys()):
        b = buckets[d]
        trend.append(
            DailyTrendPoint(
                day=d.strftime("%a"),
                date=d.isoformat(),
                reservations=b["reservations"],
                completed_pickups=b["completed_pickups"],
                meals_rescued=b["meals"],
                revenue_recovered=round(b["revenue"], 2),
                student_savings=round(b["savings"], 2),
                food_saved_kg=round(b["food_kg"], 2),
                co2_saved_kg=round(b["co2_kg"], 2),
            )
        )
    return trend


def compute_admin_analytics(db: Session) -> AdminAnalyticsOut:
    expire_overdue_orders(db)
    now = datetime.utcnow()

    restaurants = db.query(Restaurant).all()
    listings = db.query(Listing).options(joinedload(Listing.restaurant)).all()
    orders = (
        db.query(Order)
        .options(joinedload(Order.listing), joinedload(Order.restaurant))
        .all()
    )

    active_restaurant_ids = {r.id for r in restaurants if r.is_active}
    active_listings_list = [
        l
        for l in listings
        if l.status == "ACTIVE"
        and l.quantity_remaining > 0
        and l.expires_at > now
        and l.restaurant_id in active_restaurant_ids
    ]

    # Exact requested KPI calculations
    confirmed_paid_orders = [
        o for o in orders if o.payment_status == "PAID_DEMO" and o.status in ("CONFIRMED", "COLLECTED")
    ]
    collected = [o for o in orders if o.status == "COLLECTED"]
    confirmed_uncollected = [o for o in orders if o.status == "CONFIRMED"]
    pending_payment = [o for o in orders if o.status == "PENDING_PAYMENT"]
    cancelled = [o for o in orders if o.status == "CANCELLED"]
    expired = [o for o in orders if o.status == "EXPIRED"]

    # 1. Gross reservation value = total discounted value of confirmed/paid demo reservations
    gross_reservation_value = round(sum(o.total_amount for o in confirmed_paid_orders), 2)

    # 2. Restaurant revenue recovered = actual discounted value of COMPLETED pickups
    revenue_recovered = round(sum(o.total_amount for o in collected), 2)

    # 3. Student savings = (original - discounted) for COMPLETED pickups only
    student_savings = round(sum(o.savings_amount for o in collected), 2)

    # 4. Estimated surplus meals diverted = ONLY meals explicitly marked as otherwise-unsold surplus AND collected
    surplus_diverted_orders = [
        o for o in collected if o.listing and o.listing.is_otherwise_unsold_surplus
    ]
    estimated_surplus_meals_diverted = sum(o.quantity for o in surplus_diverted_orders)
    total_food_kg = round(sum(o.weight_saved_kg for o in surplus_diverted_orders), 2)
    total_co2_kg = round(sum(o.co2_saved_kg for o in surplus_diverted_orders), 2)

    total_meals_collected = sum(o.quantity for o in collected)
    eligible_for_conversion = len(collected) + len(confirmed_uncollected) + len(expired) + len(cancelled)
    conversion_rate = (
        round((len(collected) / eligible_for_conversion) * 100, 1)
        if eligible_for_conversion > 0
        else 0.0
    )

    cat_map: dict[str, dict] = defaultdict(
        lambda: {"meals": 0, "revenue": 0.0, "savings": 0.0, "food_kg": 0.0}
    )
    for o in collected:
        cat = o.listing.category if o.listing else "Other"
        cat_map[cat]["meals"] += o.quantity
        cat_map[cat]["revenue"] += o.total_amount
        cat_map[cat]["savings"] += o.savings_amount
        if o.listing and o.listing.is_otherwise_unsold_surplus:
            cat_map[cat]["food_kg"] += o.weight_saved_kg

    category_breakdown = sorted(
        [
            CategoryBreakdownPoint(
                category=cat,
                meals_rescued=vals["meals"],
                revenue_recovered=round(vals["revenue"], 2),
                student_savings=round(vals["savings"], 2),
                food_saved_kg=round(vals["food_kg"], 2),
            )
            for cat, vals in cat_map.items()
        ],
        key=lambda x: x.revenue_recovered,
        reverse=True,
    )

    leaderboard: list[RestaurantLeaderboardItem] = []
    for r in restaurants:
        r_all = [o for o in orders if o.restaurant_id == r.id]
        r_collected = [o for o in r_all if o.status == "COLLECTED"]
        r_surplus = [
            o for o in r_collected if o.listing and o.listing.is_otherwise_unsold_surplus
        ]
        r_active_listings = sum(1 for l in active_listings_list if l.restaurant_id == r.id)
        leaderboard.append(
            RestaurantLeaderboardItem(
                restaurant_id=r.id,
                name=r.name,
                zone=r.zone,
                is_active=r.is_active,
                meals_rescued=sum(o.quantity for o in r_collected),
                completed_pickups=len(r_collected),
                total_reservations=len(r_all),
                revenue_recovered=round(sum(o.total_amount for o in r_collected), 2),
                student_savings=round(sum(o.savings_amount for o in r_collected), 2),
                surplus_diverted_meals=sum(o.quantity for o in r_surplus),
                food_saved_kg=round(sum(o.weight_saved_kg for o in r_surplus), 2),
                active_listings=r_active_listings,
                rating=r.rating,
            )
        )
    leaderboard.sort(key=lambda x: (x.revenue_recovered, x.completed_pickups), reverse=True)

    # Conversion outcome slices
    conversion_outcomes = [
        OutcomeSlice(name="Collected", value=len(collected), key="COLLECTED"),
        OutcomeSlice(name="Ready for Pickup", value=len(confirmed_uncollected), key="CONFIRMED"),
        OutcomeSlice(name="Awaiting Payment", value=len(pending_payment), key="PENDING_PAYMENT"),
        OutcomeSlice(name="Cancelled", value=len(cancelled), key="CANCELLED"),
        OutcomeSlice(name="Expired", value=len(expired), key="EXPIRED"),
    ]

    # Inventory & collection outcome slices (portions)
    portions_collected = sum(o.quantity for o in collected)
    portions_reserved_waiting = sum(o.quantity for o in confirmed_uncollected)
    portions_remaining_live = sum(l.quantity_remaining for l in active_listings_list)
    portions_expired_unclaimed = sum(o.quantity for o in expired) + sum(
        l.quantity_remaining for l in listings if l.expires_at <= now
    )
    portions_cancelled = sum(o.quantity for o in cancelled)

    inventory_outcomes = [
        OutcomeSlice(name="Collected", value=portions_collected, key="collected"),
        OutcomeSlice(name="Reserved", value=portions_reserved_waiting, key="reserved"),
        OutcomeSlice(name="Live Stock", value=portions_remaining_live, key="live"),
        OutcomeSlice(name="Cancelled", value=portions_cancelled, key="cancelled"),
        OutcomeSlice(name="Expired", value=portions_expired_unclaimed, key="expired"),
    ]

    return AdminAnalyticsOut(
        total_restaurants=len(restaurants),
        active_restaurants=len(active_restaurant_ids),
        active_listings=len(active_listings_list),
        total_orders=len(orders),
        collected_orders=len(collected),
        gross_reservation_value=gross_reservation_value,
        total_revenue_recovered=revenue_recovered,
        total_student_savings=student_savings,
        estimated_surplus_meals_diverted=estimated_surplus_meals_diverted,
        confirmed_uncollected_orders=len(confirmed_uncollected),
        pending_payment_orders=len(pending_payment),
        cancelled_orders=len(cancelled),
        expired_orders=len(expired),
        total_meals_rescued=total_meals_collected,
        total_food_saved_kg=total_food_kg,
        total_co2_saved_kg=total_co2_kg,
        total_portions_available=portions_remaining_live,
        conversion_rate_percent=conversion_rate,
        metric_definitions={
            "gross_reservation_value": "Total discounted value of confirmed & paid demo reservations (status: CONFIRMED or COLLECTED, payment_status: PAID_DEMO).",
            "revenue_recovered": "Actual discounted value of completed pickups only (status: COLLECTED). Excludes cancelled, expired, and unpaid holds.",
            "student_savings": "Original price minus discounted LastCall price summed strictly across completed pickups (status: COLLECTED).",
            "estimated_surplus_meals_diverted": "Only counts collected meals explicitly flagged in demo data as otherwise-unsold surplus (is_otherwise_unsold_surplus = true). Promotional discounted meals are excluded.",
        },
        daily_trend=_build_daily_trend(orders, days=7),
        category_breakdown=category_breakdown,
        leaderboard=leaderboard,
        conversion_outcomes=conversion_outcomes,
        inventory_outcomes=inventory_outcomes,
    )


def compute_partner_analytics(db: Session, restaurant_id: int) -> PartnerAnalyticsOut:
    expire_overdue_orders(db)
    now = datetime.utcnow()
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    listings = db.query(Listing).filter(Listing.restaurant_id == restaurant_id).all()
    orders = db.query(Order).filter(Order.restaurant_id == restaurant_id).all()

    collected = [o for o in orders if o.status == "COLLECTED"]
    active_listings = [
        l
        for l in listings
        if l.status == "ACTIVE" and l.quantity_remaining > 0 and l.expires_at > now
    ]
    non_expired = [l for l in listings if l.expires_at > now]

    return PartnerAnalyticsOut(
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        active_listings=len(active_listings),
        total_portions_available=sum(l.quantity_remaining for l in active_listings),
        inventory_remaining=sum(l.quantity_remaining for l in non_expired),
        inventory_capacity=sum(l.quantity_total for l in non_expired),
        total_reservations=len(orders),
        active_reservations=sum(1 for o in orders if o.status in ("CONFIRMED", "PENDING_PAYMENT")),
        collected_orders=len(collected),
        total_meals_rescued=sum(o.quantity for o in collected),
        revenue_recovered=round(sum(o.total_amount for o in collected), 2),
        food_saved_kg=round(sum(o.weight_saved_kg for o in collected), 2),
        co2_saved_kg=round(sum(o.co2_saved_kg for o in collected), 2),
        daily_trend=_build_daily_trend(orders, days=7),
    )


def compute_student_impact(db: Session, user_id: int) -> StudentImpactOut:
    expire_overdue_orders(db)
    orders = (
        db.query(Order)
        .options(joinedload(Order.listing))
        .filter(Order.user_id == user_id)
        .all()
    )
    collected = [o for o in orders if o.status == "COLLECTED"]
    surplus_collected = [
        o for o in collected if o.listing and o.listing.is_otherwise_unsold_surplus
    ]
    return StudentImpactOut(
        user_id=user_id,
        meals_rescued=sum(o.quantity for o in collected),
        active_reservations=sum(1 for o in orders if o.status in ("CONFIRMED", "PENDING_PAYMENT")),
        total_spent=round(sum(o.total_amount for o in collected), 2),
        total_saved=round(sum(o.savings_amount for o in collected), 2),
        food_saved_kg=round(sum(o.weight_saved_kg for o in surplus_collected), 2),
        co2_saved_kg=round(sum(o.co2_saved_kg for o in surplus_collected), 2),
    )
