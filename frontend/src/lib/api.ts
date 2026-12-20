import type {
  AdminAnalytics,
  CreateListingPayload,
  HealthResponse,
  IntelligenceInput,
  IntelligenceRecommendation,
  Listing,
  Order,
  PartnerAnalytics,
  PaymentMethod,
  Restaurant,
  StudentImpact,
  UpdateListingPayload,
  User,
  UserRole,
  VerifyOrderResponse,
} from '../types'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const errBody = await res.json()
      if (errBody?.detail) {
        message = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail)
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message)
  }

  if (res.status === 204) {
    return undefined as T
  }
  return res.json() as Promise<T>
}

export const api = {
  baseUrl: API_BASE,
  health: () => request<HealthResponse>('/api/health'),

  getDemoUsers: () => request<User[]>('/api/auth/demo-users'),
  demoLogin: (params: { user_id?: number; role?: UserRole }) =>
    request<User>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  getRestaurants: () => request<Restaurant[]>('/api/restaurants'),
  updateRestaurant: (id: number, data: Partial<Pick<Restaurant, 'is_active' | 'closing_time'>>) =>
    request<Restaurant>(`/api/restaurants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getListings: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'All') {
        qs.set(k, String(v))
      }
    })
    const query = qs.toString()
    return request<Listing[]>(`/api/listings${query ? `?${query}` : ''}`)
  },
  getListing: (id: number) => request<Listing>(`/api/listings/${id}`),
  createListing: (payload: CreateListingPayload) =>
    request<Listing>('/api/listings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateListing: (id: number, data: UpdateListingPayload) =>
    request<Listing>(`/api/listings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteListing: (id: number) =>
    request<{ action: 'deleted' | 'deactivated'; message: string }>(`/api/listings/${id}`, {
      method: 'DELETE',
    }),

  getOrders: (params: { user_id?: number; restaurant_id?: number; status?: string } = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'ALL') {
        qs.set(k, String(v))
      }
    })
    const query = qs.toString()
    return request<Order[]>(`/api/orders${query ? `?${query}` : ''}`)
  },
  createOrder: (payload: {
    user_id: number
    listing_id: number
    quantity: number
    note: string
    idempotency_key?: string
  }) =>
    request<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  payOrder: (
    orderId: number,
    payload: { payment_method: PaymentMethod; simulate_failure?: boolean },
  ) =>
    request<Order>(`/api/orders/${orderId}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyOrder: (payload: {
    token?: string
    reservation_ref?: string
    restaurant_id?: number
    dry_run?: boolean
  }) =>
    request<VerifyOrderResponse>('/api/orders/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  collectOrder: (orderId: number, pickup_code?: string) =>
    request<Order>(`/api/orders/${orderId}/collect`, {
      method: 'POST',
      body: JSON.stringify({ pickup_code }),
    }),
  cancelOrder: (orderId: number) =>
    request<Order>(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
    }),

  getAdminAnalytics: () => request<AdminAnalytics>('/api/analytics/admin'),
  getPartnerAnalytics: (restaurantId: number) =>
    request<PartnerAnalytics>(`/api/analytics/partner/${restaurantId}`),
  getStudentImpact: (userId: number) => request<StudentImpact>(`/api/analytics/student/${userId}`),
  getPartnerIntelligence: (restaurantId: number) =>
    request<IntelligenceRecommendation[]>(`/api/intelligence/partner/${restaurantId}`),
  recommendSurplus: (payload: IntelligenceInput) =>
    request<IntelligenceRecommendation>('/api/intelligence/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSwiggyMcpStatus: () =>
    request<{
      server_name: string
      endpoint_url: string
      auth_required: string
      configured: boolean
      connected: boolean
      mode: 'live' | 'demo_fallback'
      blocker: string | null
      documented_tools: { name: string; category: string; lastcall_relevance: string }[]
      unsupported_lastcall_capabilities: string[]
      note: string
    }>('/api/integrations/swiggy-mcp/status'),
  resetDemoData: () =>
    request<{ status: string; counts: Record<string, number> }>('/api/admin/reset-demo', {
      method: 'POST',
    }),
}
