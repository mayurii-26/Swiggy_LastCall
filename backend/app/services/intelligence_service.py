from datetime import datetime
from sqlalchemy.orm import Session, joinedload

from app.models import Listing, Order
from app.schemas.intelligence import IntelligenceInput, IntelligenceRecommendation

DISCLAIMER_TEXT = (
    "Rule-based prototype intelligence engine using seeded demo historical data "
    "(not trained AI/ML or actual Swiggy order history). Safe collection windows are never extended."
)

# Transparent base discount rules by food category perishability
CATEGORY_BASE_DISCOUNT: dict[str, int] = {
    "Bakery & Snacks": 30,
    "Desserts": 28,
    "Bowls & Meals": 25,
    "Combos": 22,
    "Beverages": 20,
}

# Fallback baseline velocity (portions expected to sell per hour at full price)
DEFAULT_CATEGORY_HOURLY_RATE: dict[str, float] = {
    "Bowls & Meals": 2.4,
    "Bakery & Snacks": 1.9,
    "Combos": 2.0,
    "Beverages": 2.6,
    "Desserts": 1.3,
}


def compute_demo_category_demand(db: Session) -> dict[str, dict]:
    """Derives simple historical demand stats per category from seeded SQLite demo orders."""
    orders = (
        db.query(Order)
        .options(joinedload(Order.listing))
        .filter(Order.status.notin_(["CANCELLED", "EXPIRED"]))
        .all()
    )
    qty_by_cat: dict[str, int] = {}
    for o in orders:
        cat = o.listing.category if o.listing else "Bowls & Meals"
        qty_by_cat[cat] = qty_by_cat.get(cat, 0) + o.quantity

    total_qty = sum(qty_by_cat.values()) or 1
    avg_qty = total_qty / max(1, len(CATEGORY_BASE_DISCOUNT))

    stats: dict[str, dict] = {}
    for cat, default_rate in DEFAULT_CATEGORY_HOURLY_RATE.items():
        sold = qty_by_cat.get(cat, 0)
        ratio = sold / avg_qty if avg_qty > 0 else 1.0
        if ratio >= 1.2:
            demand_level = "HIGH"
            adjusted_rate = round(default_rate * 1.2, 2)
        elif ratio >= 0.7:
            demand_level = "MEDIUM"
            adjusted_rate = round(default_rate * 1.0, 2)
        else:
            demand_level = "LOW"
            adjusted_rate = round(default_rate * 0.7, 2)

        stats[cat] = {
            "demo_units_sold": sold,
            "demand_category": demand_level,
            "hourly_rate": adjusted_rate,
        }
    return stats


def _round_to_5(value: float) -> int:
    return int(round(value / 5.0) * 5)


def generate_recommendation(
    payload: IntelligenceInput,
    category_stats: dict[str, dict],
) -> IntelligenceRecommendation:
    """Transparent, deterministic Python rule engine for surplus & pricing guidance."""
    # Safety clamp: remaining cannot exceed prepared - sold
    max_possible_remaining = max(0, payload.quantity_prepared - payload.quantity_sold)
    safe_remaining = min(payload.remaining_quantity, max(max_possible_remaining, payload.remaining_quantity))
    if safe_remaining > payload.quantity_prepared:
        safe_remaining = payload.quantity_prepared

    cat_info = category_stats.get(
        payload.category,
        {"demo_units_sold": 0, "demand_category": "MEDIUM", "hourly_rate": 1.8},
    )
    demand_category: str = cat_info["demand_category"]
    hourly_rate: float = cat_info["hourly_rate"]
    demo_units_sold: int = cat_info["demo_units_sold"]

    remaining_ratio = safe_remaining / max(1, payload.quantity_prepared)
    hours_left = payload.minutes_until_deadline / 60.0

    # 1. Expected full-price sales before deadline (demo baseline)
    expected_regular_sales = int(min(safe_remaining, round(hourly_rate * hours_left * 0.55)))
    if payload.minutes_until_deadline <= 45:
        expected_regular_sales = min(expected_regular_sales, 1)

    potential_surplus = max(0, safe_remaining - expected_regular_sales)
    # Guarantee surplus never exceeds actual remaining quantity
    potential_surplus = min(potential_surplus, safe_remaining)

    # 2. Surplus risk indicator
    if safe_remaining == 0:
        risk = "LOW"
    elif (payload.minutes_until_deadline <= 45 and potential_surplus >= 2) or (
        payload.minutes_until_deadline <= 60 and remaining_ratio >= 0.45
    ):
        risk = "CRITICAL"
    elif (payload.minutes_until_deadline <= 90 and potential_surplus >= 2) or (
        remaining_ratio >= 0.55 and payload.minutes_until_deadline <= 150
    ):
        risk = "HIGH"
    elif potential_surplus >= 1 or remaining_ratio >= 0.30:
        risk = "MODERATE"
    else:
        risk = "LOW"

    # 3. Suggested LastCall listing quantity (NEVER exceeds actual remaining_quantity)
    if safe_remaining == 0:
        rec_qty = 0
    elif risk in ("CRITICAL", "HIGH"):
        rec_qty = safe_remaining
    elif potential_surplus > 0:
        rec_qty = potential_surplus
    else:
        rec_qty = min(safe_remaining, max(1, round(safe_remaining * 0.5)))
    rec_qty = max(0, min(rec_qty, safe_remaining))

    # 4. Suggested discount % (category base + deadline urgency + surplus pressure + demand)
    base_disc = CATEGORY_BASE_DISCOUNT.get(payload.category, 25)
    urgency_bonus = (
        25
        if payload.minutes_until_deadline <= 45
        else 15
        if payload.minutes_until_deadline <= 90
        else 8
        if payload.minutes_until_deadline <= 150
        else 0
    )
    stock_bonus = 10 if remaining_ratio >= 0.65 else 5 if remaining_ratio >= 0.45 else 0
    demand_bonus = 5 if demand_category == "LOW" else -5 if demand_category == "HIGH" and payload.minutes_until_deadline > 120 else 0

    raw_discount = base_disc + urgency_bonus + stock_bonus + demand_bonus
    rec_discount = max(15, min(65, _round_to_5(raw_discount)))

    rec_price = round(payload.original_price * (1 - rec_discount / 100.0))
    # Guarantee discounted price is strictly lower than original and >= ₹1
    rec_price = max(1.0, min(float(rec_price), payload.original_price - 1.0 if payload.original_price > 1 else payload.original_price * 0.85))
    estimated_recovery = round(rec_qty * rec_price, 2)

    # 5. Suggested listing / release time (never extends safe collection deadline!)
    if safe_remaining == 0:
        release_in_min = 0
        release_label = "No release needed — batch sold out"
    elif risk == "CRITICAL":
        release_in_min = 0
        release_label = "Release immediately — keep existing safe deadline"
    elif risk == "HIGH":
        release_in_min = 0
        release_label = f"Release now ({payload.minutes_until_deadline}m left before cutoff)"
    elif risk == "MODERATE":
        release_in_min = min(15, max(0, payload.minutes_until_deadline - 20))
        release_label = (
            f"Release within {release_in_min} min to capture evening hostel traffic"
            if release_in_min > 0
            else "Release now before collection cutoff"
        )
    else:
        release_in_min = min(30, max(0, payload.minutes_until_deadline - 30))
        release_label = (
            f"Monitor for {release_in_min} min, then list remaining surplus"
            if release_in_min > 0
            else "Monitor closely; release before final 30 min"
        )

    # 6. Clear explanation & rule-by-rule reasoning
    historical_note = (
        f"{demo_units_sold} demo units rescued historically in {payload.category} "
        f"({demand_category.title()} demo demand)"
    )

    if safe_remaining == 0:
        summary = "This batch has no remaining portions to discount on LastCall."
    else:
        summary = (
            f"Based on {safe_remaining} remaining portions, {payload.minutes_until_deadline} min "
            f"left until the safe collection deadline, and {demand_category.lower()} demo demand "
            f"for {payload.category}, consider listing {rec_qty} portion(s) at a {rec_discount}% "
            f"discount (₹{int(round(rec_price))})."
        )

    reasoning = [
        f"Inventory pressure: {safe_remaining} of {payload.quantity_prepared} portions remain unsold ({round(remaining_ratio * 100)}%) → {risk.title()} risk.",
        f"Time to safe deadline: {payload.minutes_until_deadline} min remaining → +{urgency_bonus}% urgency adjustment (deadline is never extended).",
        f"Category rule: {payload.category} carries a {base_disc}% base markdown for closing-hour freshness.",
        f"Demo demand signal: {historical_note}, estimating ~{expected_regular_sales} regular sale(s) before cutoff.",
        f"Safety bound: Recommended quantity ({rec_qty}) is capped at actual available stock ({safe_remaining}).",
    ]

    return IntelligenceRecommendation(
        listing_id=payload.listing_id,
        title=payload.title,
        category=payload.category,
        original_price=payload.original_price,
        quantity_prepared=payload.quantity_prepared,
        quantity_sold=payload.quantity_sold,
        remaining_quantity=safe_remaining,
        minutes_until_deadline=payload.minutes_until_deadline,
        surplus_risk=risk,
        expected_demand_category=demand_category,
        historical_demand_note=historical_note,
        expected_regular_sales=expected_regular_sales,
        potential_surplus_quantity=potential_surplus,
        recommended_listing_quantity=rec_qty,
        recommended_discount_percent=rec_discount,
        recommended_discounted_price=round(rec_price, 2),
        estimated_revenue_recovery=estimated_recovery,
        recommended_release_time=release_label,
        release_in_minutes=release_in_min,
        collection_window_preserved=True,
        summary=summary,
        reasoning_points=reasoning,
        disclaimer=DISCLAIMER_TEXT,
    )


def recommend_for_restaurant(db: Session, restaurant_id: int) -> list[IntelligenceRecommendation]:
    now = datetime.utcnow()
    category_stats = compute_demo_category_demand(db)
    listings = (
        db.query(Listing)
        .filter(
            Listing.restaurant_id == restaurant_id,
            Listing.expires_at > now,
            Listing.quantity_remaining > 0,
        )
        .all()
    )

    risk_order = {"CRITICAL": 0, "HIGH": 1, "MODERATE": 2, "LOW": 3}
    recs: list[IntelligenceRecommendation] = []
    for l in listings:
        mins_left = max(1, int((l.expires_at - now).total_seconds() // 60))
        sold = max(0, l.quantity_total - l.quantity_remaining)
        inp = IntelligenceInput(
            listing_id=l.id,
            title=l.title,
            category=l.category,
            original_price=l.original_price,
            quantity_prepared=l.quantity_total,
            quantity_sold=sold,
            remaining_quantity=l.quantity_remaining,
            minutes_until_deadline=mins_left,
        )
        recs.append(generate_recommendation(inp, category_stats))

    recs.sort(key=lambda r: (risk_order.get(r.surplus_risk, 9), r.minutes_until_deadline))
    return recs
