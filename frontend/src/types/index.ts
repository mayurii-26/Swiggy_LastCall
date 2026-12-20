export type UserRole = 'STUDENT' | 'PARTNER' | 'ADMIN'

export interface HealthResponse {
  status: string
  service: string
  environment: string
  database: string
  timestamp: string
  counts: {
    restaurants: number
    users: number
    listings: number
    orders: number
  }
}

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  campus_unit: string | null
  restaurant_id: number | null
  restaurant_name: string | null
  created_at: string
}

export interface Restaurant {
  id: number
  name: string
  zone: string
  cuisine: string
  address: string
  rating: number
  walk_minutes: number
  closing_time: string
  accent_color: string
  is_active: boolean
  created_at: string
  active_listings_count: number
  total_meals_rescued: number
  revenue_recovered: number
  food_saved_kg: number
}

export type ListingStatus = 'ACTIVE' | 'PAUSED' | 'SOLD_OUT'

export interface Listing {
  id: number
  restaurant_id: number
  restaurant_name: string
  restaurant_zone: string
  restaurant_address: string
  restaurant_cuisine: string
  restaurant_rating: number
  restaurant_walk_minutes: number
  restaurant_closing_time: string
  restaurant_accent_color: string
  restaurant_is_active: boolean
  title: string
  description: string
  category: string
  is_veg: boolean
  original_price: number
  discounted_price: number
  discount_percent: number
  savings_amount: number
  quantity_total: number
  quantity_remaining: number
  weight_kg: number
  co2_saved_per_pack_kg: number
  pickup_start: string
  pickup_end: string
  expires_at: string
  status: ListingStatus
  is_surprise_bag: boolean
  is_featured: boolean
  is_available_now: boolean
  is_otherwise_unsold_surplus: boolean
  image_url: string
  ingredients: string
  allergens: string
  preparation_info: string
  created_at: string
  updated_at: string
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'COLLECTED'
  | 'CANCELLED'
  | 'EXPIRED'

export type PaymentStatus = 'PENDING' | 'PAID_DEMO' | 'FAILED' | 'REFUNDED_DEMO'
export type PaymentMethod = 'DEMO_UPI' | 'DEMO_CARD' | 'DEMO_WALLET'

export interface Order {
  id: number
  reservation_id: string
  pickup_code: string
  qr_token: string
  qr_payload: string
  user_id: number
  user_name: string
  user_campus_unit: string | null
  listing_id: number
  listing_title: string
  listing_category: string
  is_veg: boolean
  pickup_start: string
  pickup_end: string
  restaurant_id: number
  restaurant_name: string
  restaurant_zone: string
  restaurant_address: string
  quantity: number
  unit_price: number
  original_unit_price: number
  total_amount: number
  savings_amount: number
  weight_saved_kg: number
  co2_saved_kg: number
  status: OrderStatus
  payment_status: PaymentStatus
  payment_method: PaymentMethod | null
  payment_reference: string | null
  note: string
  expires_at: string
  created_at: string
  paid_at: string | null
  collected_at: string | null
  cancelled_at: string | null
}

export interface VerifyOrderResponse {
  verified: boolean
  message: string
  order: Order
}

export interface DailyTrendPoint {
  day: string
  date: string
  reservations: number
  completed_pickups: number
  meals_rescued: number
  revenue_recovered: number
  student_savings: number
  food_saved_kg: number
  co2_saved_kg: number
}

export interface CategoryBreakdownPoint {
  category: string
  meals_rescued: number
  revenue_recovered: number
  student_savings: number
  food_saved_kg: number
}

export interface RestaurantLeaderboardItem {
  restaurant_id: number
  name: string
  zone: string
  is_active: boolean
  meals_rescued: number
  completed_pickups: number
  total_reservations: number
  revenue_recovered: number
  student_savings: number
  surplus_diverted_meals: number
  food_saved_kg: number
  active_listings: number
  rating: number
}

export interface OutcomeSlice {
  name: string
  value: number
  key: string
}

export interface AdminAnalytics {
  total_restaurants: number
  active_restaurants: number
  active_listings: number
  total_orders: number
  collected_orders: number
  gross_reservation_value: number
  total_revenue_recovered: number
  total_student_savings: number
  estimated_surplus_meals_diverted: number
  confirmed_uncollected_orders: number
  pending_payment_orders: number
  cancelled_orders: number
  expired_orders: number
  total_meals_rescued: number
  total_food_saved_kg: number
  total_co2_saved_kg: number
  total_portions_available: number
  conversion_rate_percent: number
  metric_definitions: Record<string, string>
  daily_trend: DailyTrendPoint[]
  category_breakdown: CategoryBreakdownPoint[]
  leaderboard: RestaurantLeaderboardItem[]
  conversion_outcomes: OutcomeSlice[]
  inventory_outcomes: OutcomeSlice[]
}

export interface PartnerAnalytics {
  restaurant_id: number
  restaurant_name: string
  active_listings: number
  total_portions_available: number
  inventory_remaining: number
  inventory_capacity: number
  total_reservations: number
  active_reservations: number
  collected_orders: number
  total_meals_rescued: number
  revenue_recovered: number
  food_saved_kg: number
  co2_saved_kg: number
  daily_trend: DailyTrendPoint[]
}

export interface StudentImpact {
  user_id: number
  meals_rescued: number
  active_reservations: number
  total_spent: number
  total_saved: number
  food_saved_kg: number
  co2_saved_kg: number
}

export interface CreateListingPayload {
  restaurant_id: number
  title: string
  description: string
  category: string
  is_veg: boolean
  original_price: number
  discounted_price: number
  quantity_total: number
  weight_kg: number
  pickup_start: string
  pickup_end: string
  expires_in_minutes: number
  is_surprise_bag: boolean
  is_featured: boolean
  is_available_now: boolean
  is_otherwise_unsold_surplus: boolean
  image_url: string
  ingredients: string
  allergens: string
  preparation_info: string
}

export interface UpdateListingPayload {
  title?: string
  description?: string
  category?: string
  is_veg?: boolean
  original_price?: number
  discounted_price?: number
  quantity_total?: number
  quantity_remaining?: number
  weight_kg?: number
  pickup_start?: string
  pickup_end?: string
  status?: string
  is_surprise_bag?: boolean
  is_featured?: boolean
  is_available_now?: boolean
  is_otherwise_unsold_surplus?: boolean
  image_url?: string
  ingredients?: string
  allergens?: string
  preparation_info?: string
}

export interface IntelligenceInput {
  listing_id?: number
  title: string
  category: string
  original_price: number
  quantity_prepared: number
  quantity_sold: number
  remaining_quantity: number
  minutes_until_deadline: number
}

export interface IntelligenceRecommendation {
  listing_id: number | null
  title: string
  category: string
  original_price: number
  quantity_prepared: number
  quantity_sold: number
  remaining_quantity: number
  minutes_until_deadline: number
  surplus_risk: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  expected_demand_category: 'HIGH' | 'MEDIUM' | 'LOW'
  historical_demand_note: string
  expected_regular_sales: number
  potential_surplus_quantity: number
  recommended_listing_quantity: number
  recommended_discount_percent: number
  recommended_discounted_price: number
  estimated_revenue_recovery: number
  recommended_release_time: string
  release_in_minutes: number
  collection_window_preserved: boolean
  summary: string
  reasoning_points: string[]
  disclaimer: string
}
