import os
from dotenv import load_dotenv

load_dotenv()

APP_NAME = os.getenv("APP_NAME", "Swiggy LastCall - Campus Edition API")
APP_ENV = os.getenv("APP_ENV", "development")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./lastcall.db")
CO2_KG_PER_KG_FOOD = float(os.getenv("CO2_KG_PER_KG_FOOD", "2.5"))

raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
)
CORS_ORIGINS = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
