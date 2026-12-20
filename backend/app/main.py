from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import APP_NAME, CORS_ORIGINS
from app.database import Base, SessionLocal, engine
from app.models import Listing, Order, Restaurant, User  # noqa: F401
from app.routers import analytics, auth, health, integrations, intelligence, listings, orders, restaurants
from app.services.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, force=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title=APP_NAME,
    description="REST API for Swiggy LastCall – Campus Edition surplus food rescue marketplace.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(restaurants.router)
app.include_router(listings.router)
app.include_router(orders.router)
app.include_router(analytics.router)
app.include_router(intelligence.router)
app.include_router(integrations.router)


@app.get("/")
def root():
    return {
        "message": "Swiggy LastCall – Campus Edition API is running.",
        "docs": "/docs",
        "health": "/api/health",
    }
