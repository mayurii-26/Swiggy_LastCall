import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Info,
  Leaf,
  Package,
  RefreshCw,
  Store,
  TrendingUp,
  Wallet,
  Plug,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import type { AdminAnalytics } from '../../types'
import type { CampusOption } from '../../lib/navigation'
import { api } from '../../lib/api'
import { formatINR } from '../../lib/format'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui'

interface AdminOverviewProps {
  campus: CampusOption
  analytics: AdminAnalytics | null
  loading: boolean
  error: string | null
  onRetry: () => void
  onNavigate: (route: string) => void
}

export function AdminOverviewPage({
  campus,
  analytics,
  loading,
  error,
  onRetry,
  onNavigate,
}: AdminOverviewProps) {
  const [mcpStatus, setMcpStatus] = useState<{
    mode: 'live' | 'demo_fallback'
    endpoint_url: string
    auth_required: string
    blocker: string | null
    unsupported_lastcall_capabilities: string[]
    note: string
  } | null>(null)
  const [mcpLoading, setMcpLoading] = useState(true)
  const [mcpError, setMcpError] = useState(false)

  useEffect(() => {
    setMcpLoading(true)
    api
      .getSwiggyMcpStatus()
      .then((res) => {
        setMcpStatus(res)
        setMcpError(false)
      })
      .catch(() => setMcpError(true))
      .finally(() => setMcpLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      {/* Subtle Sample Data Disclosure */}
      <div className="flex items-center gap-2 rounded-xl border border-[#EFECE6] bg-white/80 px-3.5 py-2 text-[11px] text-[#8A847C]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
        <p>
          Metrics are calculated from seeded sample SQLite records unless connected to verified live sources. Promotional discounts are excluded from <strong>Est. Surplus Meals Diverted</strong>.
        </p>
      </div>

      <PageHeader
        eyebrow={`Admin • ${campus.shortName}`}
        title="Campus Operations Overview"
        description="Commercial recovery, student savings, and conservatively measured surplus diversion across SQLite records."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => onNavigate('analytics')}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              View All Charts
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Computing live KPIs from SQLite..." />
      ) : !analytics ? (
        <EmptyState title="No analytics available" description="Create or restore sample records to view metrics." />
      ) : (
        <>
          {/* Exact 8 Required Overview KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Restaurant Partners"
              value={analytics.total_restaurants}
              subtext={`${analytics.active_restaurants} currently active`}
              icon={<Store className="h-4 w-4" />}
              tone="neutral"
            />
            <StatCard
              label="Active Meal Listings"
              value={analytics.active_listings}
              subtext={`${analytics.total_portions_available} portions remaining live`}
              icon={<Package className="h-4 w-4" />}
              tone="brand"
            />
            <StatCard
              label="Total Reservations"
              value={analytics.total_orders}
              subtext={`${analytics.confirmed_uncollected_orders} awaiting pickup • ${analytics.pending_payment_orders} unpaid`}
              icon={<ClipboardList className="h-4 w-4" />}
              tone="warning"
            />
            <StatCard
              label="Completed Pickups"
              value={analytics.collected_orders}
              subtext={`${analytics.conversion_rate_percent}% reservation-to-pickup conversion`}
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="positive"
            />
            <StatCard
              label="Gross Reservation Value"
              value={formatINR(analytics.gross_reservation_value)}
              subtext="Confirmed & paid reservations"
              icon={<TrendingUp className="h-4 w-4" />}
              tone="neutral"
            />
            <StatCard
              label="Revenue Recovered"
              value={formatINR(analytics.total_revenue_recovered)}
              subtext="Completed pickups only (collected)"
              icon={<IndianRupee className="h-4 w-4" />}
              tone="brand"
            />
            <StatCard
              label="Student Savings"
              value={formatINR(analytics.total_student_savings)}
              subtext="Original minus LastCall (completed)"
              icon={<Wallet className="h-4 w-4" />}
              tone="positive"
            />
            <StatCard
              label="Est. Surplus Meals Diverted"
              value={analytics.estimated_surplus_meals_diverted}
              subtext={`Of ${analytics.total_meals_rescued} collected meals (${analytics.total_food_saved_kg.toFixed(1)} kg)`}
              icon={<Leaf className="h-4 w-4" />}
              tone="positive"
            />
          </div>

          {/* Transparent Methodology Box */}
          <Card className="bg-[#FAF8F5] border-[#E8E3DC]" padding="sm">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E5A54]">
              Metric Calculation Definitions (Calculated Live from SQLite)
            </p>
            <div className="grid gap-2.5 text-xs text-[#5E5A54] md:grid-cols-2">
              <p>
                <strong className="text-[#1F1D1A]">Gross Reservation Value:</strong>{' '}
                {analytics.metric_definitions.gross_reservation_value}
              </p>
              <p>
                <strong className="text-[#1F1D1A]">Revenue Recovered:</strong>{' '}
                {analytics.metric_definitions.revenue_recovered}
              </p>
              <p>
                <strong className="text-[#1F1D1A]">Student Savings:</strong>{' '}
                {analytics.metric_definitions.student_savings}
              </p>
              <p>
                <strong className="text-[#1F1D1A]">Estimated Surplus Diverted:</strong>{' '}
                {analytics.metric_definitions.estimated_surplus_meals_diverted}
              </p>
            </div>
          </Card>

          {/* Main Overview Trend + Top Outlets */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                    Reservations vs. Completed Pickups
                  </h2>
                  <p className="text-xs text-[#8A847C]">7-day operational volume from SQLite</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('analytics')}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  7 Charts
                </Button>
              </div>
              {analytics.daily_trend.length === 0 ? (
                <EmptyState title="No trend data yet" description="Orders will appear here as reservations occur." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.daily_trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area
                        type="monotone"
                        dataKey="reservations"
                        name="Reservations"
                        stroke="#FC8019"
                        fill="#FC8019"
                        fillOpacity={0.14}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="completed_pickups"
                        name="Completed Pickups"
                        stroke="#15803D"
                        fill="#15803D"
                        fillOpacity={0.14}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                  Restaurant Performance
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate('restaurants')}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Manage
                </Button>
              </div>
              <div className="divide-y divide-[#F0ECE6]">
                {analytics.leaderboard.map((item, i) => (
                  <div key={item.restaurant_id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3F0EB] text-[11px] font-bold text-[#5E5A54]">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F1D1A]">{item.name}</p>
                        <p className="text-[11px] text-[#8A847C]">
                          {item.completed_pickups} pickups • {item.surplus_diverted_meals} surplus diverted
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-display text-sm font-bold text-[#1F1D1A] tabular-nums">
                      {formatINR(item.revenue_recovered)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          {/* Swiggy MCP Integration Status (consumed via FastAPI REST only) */}
          <Card className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-[#FC8019]" />
                <h2 className="font-display text-sm font-bold text-[#1F1D1A]">
                  Swiggy Food MCP Adapter Status
                </h2>
              </div>
              {mcpLoading ? (
                <span className="text-xs font-medium text-[#8A847C]">Checking status...</span>
              ) : mcpError ? (
                <span className="rounded-full border border-[#F2C6C2] bg-[#FEF3F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B42318]">
                  Unavailable
                </span>
              ) : (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    mcpStatus?.mode === 'live'
                      ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                      : 'border-[#FCD5B5] bg-[#FFF4EA] text-[#C25900]'
                  }`}
                >
                  {mcpStatus?.mode === 'live' ? 'Live Connected' : 'Fallback Active (Sample Data)'}
                </span>
              )}
            </div>
            {mcpStatus && !mcpError && (
              <div className="space-y-1 text-xs text-[#5E5A54]">
                <p>
                  <strong className="text-[#1F1D1A]">Endpoint:</strong>{' '}
                  <code className="rounded bg-[#F3F0EB] px-1.5 py-0.5 text-[11px]">
                    {mcpStatus.endpoint_url}
                  </code>{' '}
                  • Auth: {mcpStatus.auth_required}
                </p>
                {mcpStatus.blocker && (
                  <p className="text-[#B45309]">
                    <strong>Blocker:</strong> {mcpStatus.blocker}
                  </p>
                )}
                <p className="text-[11px] text-[#8A847C]">
                  {mcpStatus.note} See <code>SWIGGY_MCP_ASSESSMENT.md</code> for capability limits.
                </p>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
