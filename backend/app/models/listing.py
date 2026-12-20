from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class Listing(Base):
    __tablename__ = "listings"

    id = Column(Integer, primary_key=True, index=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text, default="", nullable=False)
    category = Column(String(60), nullable=False, index=True)
    is_veg = Column(Boolean, default=True, nullable=False)
    original_price = Column(Float, nullable=False)
    discounted_price = Column(Float, nullable=False)
    quantity_total = Column(Integer, nullable=False)
    quantity_remaining = Column(Integer, nullable=False)
    weight_kg = Column(Float, default=0.45, nullable=False)
    pickup_start = Column(String(20), nullable=False)
    pickup_end = Column(String(20), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False, index=True)  # ACTIVE | PAUSED | SOLD_OUT
    is_surprise_bag = Column(Boolean, default=False, nullable=False)
    is_featured = Column(Boolean, default=False, nullable=False)
    is_available_now = Column(Boolean, default=True, nullable=False)
    # Explicitly distinguishes otherwise-unsold closing surplus from general promo discounts
    is_otherwise_unsold_surplus = Column(Boolean, default=True, nullable=False)
    image_url = Column(Text, default="", nullable=False)
    ingredients = Column(Text, default="", nullable=False)
    allergens = Column(Text, default="", nullable=False)
    preparation_info = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    restaurant = relationship("Restaurant", back_populates="listings")
    orders = relationship("Order", back_populates="listing", cascade="all, delete-orphan")
