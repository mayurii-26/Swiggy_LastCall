from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False, unique=True)
    zone = Column(String(80), nullable=False, index=True)
    cuisine = Column(String(120), nullable=False)
    address = Column(String(240), nullable=False)
    rating = Column(Float, default=4.3, nullable=False)
    walk_minutes = Column(Integer, default=5, nullable=False)
    closing_time = Column(String(20), default="23:30", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    accent_color = Column(String(20), default="#FC8019", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    staff_users = relationship("User", back_populates="restaurant")
    listings = relationship("Listing", back_populates="restaurant", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="restaurant", cascade="all, delete-orphan")
