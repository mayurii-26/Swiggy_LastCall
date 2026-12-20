from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    reservation_id = Column(String(32), unique=True, index=True, nullable=False)
    pickup_code = Column(String(16), unique=True, index=True, nullable=False)
    qr_token = Column(String(64), unique=True, index=True, nullable=False)
    idempotency_key = Column(String(80), unique=True, index=True, nullable=True)

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)

    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Float, nullable=False)
    original_unit_price = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    savings_amount = Column(Float, nullable=False)
    weight_saved_kg = Column(Float, nullable=False)
    co2_saved_kg = Column(Float, nullable=False)

    # PENDING_PAYMENT | CONFIRMED | COLLECTED | CANCELLED | EXPIRED
    status = Column(String(24), default="PENDING_PAYMENT", nullable=False, index=True)
    # PENDING | PAID_DEMO | FAILED | REFUNDED_DEMO
    payment_status = Column(String(24), default="PENDING", nullable=False)
    payment_method = Column(String(24), nullable=True)  # DEMO_UPI | DEMO_CARD | DEMO_WALLET
    payment_reference = Column(String(40), nullable=True)

    note = Column(String(240), default="", nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    paid_at = Column(DateTime, nullable=True)
    collected_at = Column(DateTime, nullable=True)
    cancelled_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="orders")
    listing = relationship("Listing", back_populates="orders")
    restaurant = relationship("Restaurant", back_populates="orders")
