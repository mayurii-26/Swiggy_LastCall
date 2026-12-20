import {
  Plus,
  IndianRupee,
  Package,
  ClipboardCheck,
  CheckCircle2,
  Layers,
  Utensils,
  ArrowRight,
  RefreshCw,
  Store,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import type { Listing, Order, PartnerAnalytics, Restaurant, User } from '../../types'
import { formatINR } from '../../lib/format'
import { ListingStatusBadge, OrderStatusBadge, VegBadge } from '../../components/StatusBadge'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui'

interface PartnerOverviewProps {
  currentUser: User
  restaurants: Restaurant[]
  selectedRestaurant: Restaurant | null
  onSelectRestaurantId: (id: number) => void
  analytics: PartnerAnalytics | null
  listings: Listing[]
  orders: Order[]
  loading: boolean
  error: string | null
  onRetry: () => void
  onOpenCreate: () => void
  onNavigate: (route: string) => void
}

export function PartnerOverviewPage({
  currentUser,
  restaurants,
  selectedRestaurant,
  onSelectRestaurantId,
  analytics,
  listings,
  orders,
  loading,
  error,
  onRetry,
  onOpenCreate,
  onNavigate,
}: PartnerOverviewProps) {
  const pendingOrders = orders.filter((o) => o.status === 'CONFIRMED').slice(0, 4)
  const liveListings = listings.filter((l) => l.status === 'ACTIVE').slice(0, 4)
  const remainingPct =
    analytics && analytics.inventory_capacity > 0
      ? Math.round((analytics.inventory_remaining / analytics.inventory_capacity) * 100)
      : 0

  return (
    <div className="space-y-6">
      {/* Restaurant Partner identity bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FCD5B5] bg-[#FFF4EA] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#1F1D1A]">
          <Store className="h-4 w-4 text-[#FC8019]" />
          <span>
            Signed in as <strong>{currentUser.name}</strong>
            {selectedRestaurant ? ` • ${selectedRestaurant.name}` : ''}
          </span>
        </div>
        <span className="rounded-full bg-white border border-[#FCD5B5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C25900]">
          Restaurant Partner
        </span>
      </div>

      <PageHeader
        eyebrow="Restaurant Partner Overview"
        title={selectedRestaurant?.name || 'Kitchen Overview'}
        description={
          selectedRestaurant
            ? `${selectedRestaurant.zone} • ${selectedRestaurant.cuisine} • Closes ${selectedRestaurant.closing_time}`
            : 'Live metrics computed directly from SQLite reservations and listings.'
        }
        actions={
          <>
            <select
              value={selectedRestaurant?.id ?? ''}
              onChange={(e) => onSelectRestaurantId(Number(e.target.value))}
              className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019]"
              aria-label="Switch restaurant partner"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button size="sm" onClick={onOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>
              New Listing
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading live outlet metrics..." />
      ) : (
        <>
          {/* Exact 6 Required Live KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Active Listings"
              value={analytics?.active_listings ?? 0}
              subtext="Live, non-expired drops visible to students"
              icon={<Package className="h-4 w-4" />}
              tone="neutral"
            />
            <StatCard
              label="Meals Available"
              value={analytics?.total_portions_available ?? 0}
              subtext="Portions open for reservation right now"
              icon={<Utensils className="h-4 w-4" />}
              tone="brand"
            />
            <StatCard
              label="Reservations Received"
              value={analytics?.total_reservations ?? 0}
              subtext={`${analytics?.active_reservations ?? 0} active holds / passes`}
              icon={<ClipboardCheck className="h-4 w-4" />}
              tone="warning"
            />
            <StatCard
              label="Completed Pickups"
              value={analytics?.collected_orders ?? 0}
              subtext={`${analytics?.total_meals_rescued ?? 0} total meals rescued`}
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="positive"
            />
            <StatCard
              label="Revenue Recovered"
              value={formatINR(analytics?.revenue_recovered ?? 0)}
              subtext={`${(analytics?.food_saved_kg ?? 0).toFixed(1)} kg surplus food saved`}
              icon={<IndianRupee className="h-4 w-4" />}
              tone="brand"
            />
            <StatCard
              label="Inventory Remaining"
              value={`${analytics?.inventory_remaining ?? 0} / ${analytics?.inventory_capacity ?? 0}`}
              subtext={`${remainingPct}% remaining across non-expired drops`}
              icon={<Layers className="h-4 w-4" />}
              tone="neutral"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Revenue Chart */}
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                    7-Day Revenue Recovery
                  </h2>
                  <p className="text-xs text-[#8A847C]">Daily surplus revenue earned before closing</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('intelligence')}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Insights
                </Button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.daily_trend ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: number) => [formatINR(v), 'Recovered']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E8E3DC',
                        boxShadow: '0 8px 20px -12px rgba(31,29,26,0.18)',
                      }}
                    />
                    <Bar dataKey="revenue_recovered" fill="#FC8019" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Pending Pickups Preview */}
            <Card className="flex flex-col lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                  Ready for Pickup
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('reservations')}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Verify QR
                </Button>
              </div>
              {pendingOrders.length === 0 ? (
                <EmptyState
                  title="Queue is clear"
                  description="No paid reservations are currently waiting for pickup."
                />
              ) : (
                <div className="space-y-2.5">
                  {pendingOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#F0ECE6] bg-[#FAF8F5] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-extrabold text-[#1F1D1A]">
                          {o.reservation_id} • <span className="font-sans font-semibold">{o.user_name}</span>
                        </p>
                        <p className="truncate text-xs text-[#5E5A54]">
                          {o.quantity}× {o.listing_title}
                        </p>
                      </div>
                      <OrderStatusBadge status={o.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Active Drops Snapshot */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">Live Surplus Drops</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate('listings')}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Manage listings
              </Button>
            </div>
            {liveListings.length === 0 ? (
              <EmptyState
                title="No live drops right now"
                description="Create a surplus meal listing so students can reserve it immediately."
                actionLabel="Create new listing"
                onAction={onOpenCreate}
              />
            ) : (
              <div className="divide-y divide-[#F0ECE6]">
                {liveListings.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <VegBadge isVeg={l.is_veg} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F1D1A]">{l.title}</p>
                        <p className="text-xs text-[#8A847C]">
                          {l.pickup_start}–{l.pickup_end} • {l.quantity_remaining}/{l.quantity_total} left • {l.discount_percent}% off
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display text-sm font-bold text-[#1F1D1A] tabular-nums">
                        {formatINR(l.discounted_price)}
                      </span>
                      <ListingStatusBadge status={l.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
