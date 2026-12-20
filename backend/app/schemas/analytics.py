from pydantic import BaseModel


class DailyTrendPoint(BaseModel):
    day: str
    date: str
    reservations: int
    completed_pickups: int
    meals_rescued: int
    revenue_recovered: float
    student_savings: float
    food_saved_kg: float
    co2_saved_kg: float


class CategoryBreakdownPoint(BaseModel):
    category: str
    meals_rescued: int
    revenue_recovered: float
    student_savings: float
    food_saved_kg: float


class RestaurantLeaderboardItem(BaseModel):
    restaurant_id: int
    name: str
    zone: str
    is_active: bool
    meals_rescued: int
    completed_pickups: int
    total_reservations: int
    revenue_recovered: float
    student_savings: float
    surplus_diverted_meals: int
    food_saved_kg: float
    active_listings: int
    rating: float


class OutcomeSlice(BaseModel):
    name: str
    value: int
    key: str


class AdminAnalyticsOut(BaseModel):
    # Exact 8 required Overview KPIs
    total_restaurants: int
    active_restaurants: int
    active_listings: int
    total_orders: int
    collected_orders: int
    gross_reservation_value: float
    total_revenue_recovered: float
    total_student_savings: float
    estimated_surplus_meals_diverted: int

    # Supporting transparent breakdown
    confirmed_uncollected_orders: int
    pending_payment_orders: int
    cancelled_orders: int
    expired_orders: int
    total_meals_rescued: int
    total_food_saved_kg: float
    total_co2_saved_kg: float
    total_portions_available: int
    conversion_rate_percent: float

    # Metric methodology strings so UI & API stay 100% transparent
    metric_definitions: dict[str, str]

    # Charts
    daily_trend: list[DailyTrendPoint]
    category_breakdown: list[CategoryBreakdownPoint]
    leaderboard: list[RestaurantLeaderboardItem]
    conversion_outcomes: list[OutcomeSlice]
    inventory_outcomes: list[OutcomeSlice]


class PartnerAnalyticsOut(BaseModel):
    restaurant_id: int
    restaurant_name: str
    active_listings: int
    total_portions_available: int
    inventory_remaining: int
    inventory_capacity: int
    total_reservations: int
    active_reservations: int
    collected_orders: int
    total_meals_rescued: int
    revenue_recovered: float
    food_saved_kg: float
    co2_saved_kg: float
    daily_trend: list[DailyTrendPoint]


class StudentImpactOut(BaseModel):
    user_id: int
    meals_rescued: int
    active_reservations: int
    total_spent: float
    total_saved: float
    food_saved_kg: float
    co2_saved_kg: float
