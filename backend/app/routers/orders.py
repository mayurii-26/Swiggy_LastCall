import random
import secrets
from datetime import datetime, timedelta
from typing import Optional
from urllib.parse import parse_qs, urlparse

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func, or_, update
from sqlalchemy.orm import Session, joinedload

from app.config import CO2_KG_PER_KG_FOOD
from app.database import get_db
from app.models import Listing, Order, User
from app.schemas.order import (
    OrderCollectRequest,
    OrderCreate,
    OrderOut,
    OrderPaymentRequest,
    OrderVerifyRequest,
    VerifyOrderResponse,
)
from app.services.serializers import serialize_order

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def _generate_pickup_code(db: Session) -> str:
    for _ in range(30):
        code = f"LC-{random.randint(1000, 9999)}"
        if not db.query(Order).filter(Order.pickup_code == code).first():
            return code
    return f"LC-{random.randint(10000, 99999)}"


def _generate_reservation_id(db: Session, pickup_code: str) -> str:
    suffix = pickup_code.replace("LC-", "")
    candidate = f"RES-LC-{suffix}"
    if not db.query(Order).filter(Order.reservation_id == candidate).first():
        return candidate
    return f"RES-LC-{random.randint(100000, 999999)}"


def _generate_qr_token() -> str:
    # Cryptographically random, URL-safe, contains NO personal information
    return f"lcq_{secrets.token_urlsafe(18)}"


def _extract_qr_token(raw_input: str) -> str:
    text = raw_input.strip()
    if text.startswith("lastcall://"):
        parsed = urlparse(text)
        qs = parse_qs(parsed.query)
        if qs.get("t"):
            return qs["t"][0].strip()
    return text


def _load_order(db: Session, order_id: int) -> Optional[Order]:
    return (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.listing),
            joinedload(Order.restaurant),
        )
        .filter(Order.id == order_id)
        .first()
    )


def expire_overdue_orders(db: Session) -> int:
    """Safely transition any overdue unpaid/uncollected orders to EXPIRED.
    Restores stock for unpaid PENDING_PAYMENT holds that timed out.
    """
    now = datetime.utcnow()
    overdue = (
        db.query(Order)
        .filter(
            Order.status.in_(["PENDING_PAYMENT", "CONFIRMED"]),
            Order.expires_at <= now,
        )
        .all()
    )
    if not overdue:
        return 0

    for order in overdue:
        previous_status = order.status
        order.status = "EXPIRED"
        # Restore held inventory only if payment was never completed
        if previous_status == "PENDING_PAYMENT":
            db.execute(
                update(Listing)
                .where(Listing.id == order.listing_id)
                .values(
                    quantity_remaining=Listing.quantity_remaining + order.quantity,
                    updated_at=now,
                )
            )
    db.commit()
    return len(overdue)


@router.get("", response_model=list[OrderOut])
def list_orders(
    user_id: Optional[int] = Query(None),
    restaurant_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    expire_overdue_orders(db)

    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.listing),
        joinedload(Order.restaurant),
    )
    if user_id is not None:
        query = query.filter(Order.user_id == user_id)
    if restaurant_id is not None:
        query = query.filter(Order.restaurant_id == restaurant_id)
    if status and status.upper() != "ALL":
        s = status.upper()
        if s == "ACTIVE":
            query = query.filter(Order.status.in_(["PENDING_PAYMENT", "CONFIRMED"]))
        else:
            query = query.filter(Order.status == s)

    orders = query.order_by(Order.created_at.desc()).all()
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db)):
    expire_overdue_orders(db)
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return serialize_order(order)


@router.post("", response_model=OrderOut, status_code=201)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    """Atomically reserve inventory inside a DB transaction.
    Prevents overselling, negative inventory, and duplicate submissions via idempotency_key.
    """
    expire_overdue_orders(db)

    # Duplicate submission guard
    if payload.idempotency_key:
        existing = (
            db.query(Order)
            .filter(Order.idempotency_key == payload.idempotency_key.strip())
            .first()
        )
        if existing:
            return serialize_order(_load_order(db, existing.id))

    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    now = datetime.utcnow()

    # Load listing metadata for pricing & clear validation messages
    listing = (
        db.query(Listing)
        .options(joinedload(Listing.restaurant))
        .filter(Listing.id == payload.listing_id)
        .first()
    )
    if not listing:
        raise HTTPException(status_code=404, detail="Meal listing not found")
    if not listing.restaurant.is_active:
        raise HTTPException(status_code=400, detail="This restaurant is currently paused")
    if listing.status != "ACTIVE":
        raise HTTPException(status_code=400, detail="This LastCall meal is no longer active")
    if listing.expires_at <= now:
        raise HTTPException(status_code=400, detail="This meal's collection window has expired")
    if payload.quantity > listing.quantity_remaining:
        raise HTTPException(
            status_code=400,
            detail=f"Only {listing.quantity_remaining} portion(s) left for this deal",
        )

    try:
        # Atomic conditional UPDATE prevents overselling & negative stock under concurrency
        result = db.execute(
            update(Listing)
            .where(
                Listing.id == payload.listing_id,
                Listing.status == "ACTIVE",
                Listing.expires_at > now,
                Listing.quantity_remaining >= payload.quantity,
            )
            .values(
                quantity_remaining=Listing.quantity_remaining - payload.quantity,
                status=case(
                    (Listing.quantity_remaining - payload.quantity == 0, "SOLD_OUT"),
                    else_=Listing.status,
                ),
                updated_at=now,
            )
        )
        if result.rowcount == 0:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="Insufficient stock or meal expired while reserving. Please refresh and try again.",
            )

        pickup_code = _generate_pickup_code(db)
        reservation_id = _generate_reservation_id(db, pickup_code)
        qr_token = _generate_qr_token()

        total_amount = round(listing.discounted_price * payload.quantity, 2)
        savings_amount = round(
            (listing.original_price - listing.discounted_price) * payload.quantity, 2
        )
        weight_saved_kg = round(listing.weight_kg * payload.quantity, 2)
        co2_saved_kg = round(weight_saved_kg * CO2_KG_PER_KG_FOOD, 2)

        order = Order(
            reservation_id=reservation_id,
            pickup_code=pickup_code,
            qr_token=qr_token,
            idempotency_key=payload.idempotency_key.strip() if payload.idempotency_key else None,
            user_id=user.id,
            listing_id=listing.id,
            restaurant_id=listing.restaurant_id,
            quantity=payload.quantity,
            unit_price=listing.discounted_price,
            original_unit_price=listing.original_price,
            total_amount=total_amount,
            savings_amount=savings_amount,
            weight_saved_kg=weight_saved_kg,
            co2_saved_kg=co2_saved_kg,
            status="PENDING_PAYMENT",
            payment_status="PENDING",
            note=payload.note.strip(),
            expires_at=listing.expires_at,
        )
        db.add(order)
        db.commit()
        return serialize_order(_load_order(db, order.id))
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Reservation transaction failed: {exc}")


@router.post("/{order_id}/pay", response_model=OrderOut)
def complete_demo_payment(
    order_id: int,
    payload: OrderPaymentRequest,
    db: Session = Depends(get_db),
):
    """Simulated checkout payment (no real payment gateway).
    Marks reservation CONFIRMED and unlocks QR pickup pass.
    """
    expire_overdue_orders(db)
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Reservation not found")

    if order.status == "CONFIRMED" and order.payment_status == "PAID_DEMO":
        return serialize_order(order)
    if order.status == "EXPIRED":
        raise HTTPException(
            status_code=400,
            detail="Reservation expired because the collection deadline passed.",
        )
    if order.status == "CANCELLED":
        raise HTTPException(status_code=400, detail="Cannot pay for a cancelled reservation.")
    if order.status == "COLLECTED":
        raise HTTPException(status_code=400, detail="This reservation has already been collected.")

    now = datetime.utcnow()
    if order.expires_at <= now:
        order.status = "EXPIRED"
        db.execute(
            update(Listing)
            .where(Listing.id == order.listing_id)
            .values(
                quantity_remaining=Listing.quantity_remaining + order.quantity,
                updated_at=now,
            )
        )
        db.commit()
        raise HTTPException(
            status_code=400,
            detail="Collection deadline passed before payment. Stock has been released.",
        )

    order.payment_method = payload.payment_method
    if payload.simulate_failure:
        order.payment_status = "FAILED"
        db.commit()
        raise HTTPException(
            status_code=402,
            detail="Simulated demo payment declined. Your meal hold is still active — please retry.",
        )

    order.status = "CONFIRMED"
    order.payment_status = "PAID_DEMO"
    order.payment_reference = f"DEMO-TXN-{random.randint(100000, 999999)}"
    order.paid_at = now
    db.commit()
    return serialize_order(_load_order(db, order.id))


@router.post("/verify", response_model=VerifyOrderResponse)
def verify_and_collect(payload: OrderVerifyRequest, db: Session = Depends(get_db)):
    """Restaurant Partner verification by QR token OR manual reservation ID / pickup code.
    Enforces outlet matching, paid/confirmed status, collection deadline, and atomic single-pickup lock.
    """
    expire_overdue_orders(db)

    raw_token = payload.token.strip() if payload.token else ""
    raw_ref = payload.reservation_ref.strip() if payload.reservation_ref else ""

    if not raw_token and not raw_ref:
        raise HTTPException(
            status_code=400,
            detail="Provide a QR verification token or a Reservation ID / Pickup Code.",
        )

    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.listing),
        joinedload(Order.restaurant),
    )

    order = None
    if raw_token:
        clean_token = _extract_qr_token(raw_token)
        order = query.filter(Order.qr_token == clean_token).first()
    if not order and raw_ref:
        upper_ref = raw_ref.upper()
        order = query.filter(
            or_(
                func.upper(Order.reservation_id) == upper_ref,
                func.upper(Order.pickup_code) == upper_ref,
                Order.qr_token == _extract_qr_token(raw_ref),
            )
        ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Reservation not found. Please check the QR pass or Reservation ID.",
        )

    if payload.restaurant_id is not None and order.restaurant_id != payload.restaurant_id:
        raise HTTPException(
            status_code=403,
            detail=f"Wrong outlet! This reservation is for {order.restaurant.name}.",
        )

    if order.status == "COLLECTED":
        if order.collected_at:
            ist_time = (order.collected_at + timedelta(hours=5, minutes=30)).strftime("%I:%M %p IST")
            detail_msg = f"Already collected at {ist_time}. Duplicate pickup rejected."
        else:
            detail_msg = "This reservation was already collected. Duplicate pickup rejected."
        raise HTTPException(
            status_code=409,
            detail=detail_msg,
        )

    if order.status == "CANCELLED":
        raise HTTPException(
            status_code=400,
            detail="This reservation was cancelled and cannot be handed over.",
        )

    now = datetime.utcnow()
    if order.status == "EXPIRED" or order.expires_at <= now:
        if order.status != "EXPIRED":
            order.status = "EXPIRED"
            db.commit()
        raise HTTPException(
            status_code=400,
            detail="Collection deadline has passed. This reservation has expired.",
        )

    if order.status != "CONFIRMED" or order.payment_status != "PAID_DEMO":
        raise HTTPException(
            status_code=400,
            detail="Payment not completed yet. Only confirmed/paid reservations can be collected.",
        )

    if payload.dry_run:
        return VerifyOrderResponse(
            verified=True,
            message=f"Valid pass for {order.quantity}× {order.listing.title}. Ready for handover.",
            order=serialize_order(order),
        )

    # Atomic single-pickup safeguard: prevents two concurrent terminals collecting the same reservation
    result = db.execute(
        update(Order)
        .where(
            Order.id == order.id,
            Order.status == "CONFIRMED",
            Order.payment_status == "PAID_DEMO",
            Order.expires_at > now,
        )
        .values(status="COLLECTED", collected_at=now)
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This reservation was just collected or expired. Handover blocked.",
        )

    db.commit()
    updated = _load_order(db, order.id)
    return VerifyOrderResponse(
        verified=True,
        message=f"Verified & marked collected: {updated.reservation_id} ({updated.quantity}× {updated.listing.title}).",
        order=serialize_order(updated),
    )


@router.post("/{order_id}/collect", response_model=OrderOut)
def collect_order(
    order_id: int,
    payload: Optional[OrderCollectRequest] = None,
    db: Session = Depends(get_db),
):
    expire_overdue_orders(db)
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Reservation not found")

    if payload and payload.pickup_code:
        if payload.pickup_code.strip().upper() not in (
            order.pickup_code.upper(),
            order.reservation_id.upper(),
        ):
            raise HTTPException(status_code=400, detail="Pickup code or Reservation ID does not match")

    res = verify_and_collect(
        OrderVerifyRequest(
            token=order.qr_token,
            restaurant_id=order.restaurant_id,
            dry_run=False,
        ),
        db=db,
    )
    return res.order


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(order_id: int, db: Session = Depends(get_db)):
    expire_overdue_orders(db)
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if order.status not in ("PENDING_PAYMENT", "CONFIRMED"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel reservation with status {order.status}",
        )

    now = datetime.utcnow()
    was_paid = order.payment_status == "PAID_DEMO"

    result = db.execute(
        update(Order)
        .where(
            Order.id == order.id,
            Order.status.in_(["PENDING_PAYMENT", "CONFIRMED"]),
        )
        .values(
            status="CANCELLED",
            cancelled_at=now,
            payment_status="REFUNDED_DEMO" if was_paid else order.payment_status,
        )
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Reservation status changed before cancellation completed.",
        )

    # Restore listing inventory atomically (reactivate only if listing itself hasn't expired)
    db.execute(
        update(Listing)
        .where(Listing.id == order.listing_id)
        .values(
            quantity_remaining=Listing.quantity_remaining + order.quantity,
            status=case(
                (
                    (Listing.status == "SOLD_OUT") & (Listing.expires_at > now),
                    "ACTIVE",
                ),
                else_=Listing.status,
            ),
            updated_at=now,
        )
    )

    db.commit()
    return serialize_order(_load_order(db, order.id))
