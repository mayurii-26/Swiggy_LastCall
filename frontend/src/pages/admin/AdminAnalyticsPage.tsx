import { RotateCcw, Info } from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from 'recharts'
import type { AdminAnalytics } from '../../types'
import { formatINR } from '../../lib/format'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui'

const CAT_COLORS = ['#FC8019', '#1F1D1A', '#15803D', '#B45309', '#5E5A54', '#A8A095']
const CONVERSION_COLORS: Record<string, string> = {
  COLLECTED: '#15803D',
  CONFIRMED: '#FC8019',
  PENDING_PAYMENT: '#D97706',
  CANCELLED: '#94A3B8',
  EXPIRED: '#B42318',
}
const INVENTORY_COLORS: Record<string, string> = {
  collected: '#15803D',
  reserved: '#FC8019',
  live: '#1F1D1A',
  cancelled: '#94A3B8',
  expired: '#B42318',
}

interface AdminAnalyticsProps {
  analytics: AdminAnalytics | null
  loading: boolean
  error: string | null
  resetting: boolean
  onRetry: () => void
  onResetDemo: () => void
}

export function AdminAnalyticsPage({
  analytics,
  loading,
  error,
  resetting,
  onRetry,
  onResetDemo,
}: AdminAnalyticsProps) {
  const hasOrders = (analytics?.total_orders ?? 0) > 0
  const conversionSlices = (analytics?.conversion_outcomes ?? []).filter((s) => s.value > 0)
  const inventorySlices = (analytics?.inventory_outcomes ?? []).filter((s) => s.value > 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl border border-[#EFECE6] bg-white/80 px-3.5 py-2 text-[11px] text-[#8A847C]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
        <p>
          Revenue Recovered ({formatINR(analytics?.total_revenue_recovered ?? 0)}) and Student Savings ({formatINR(analytics?.total_student_savings ?? 0)}) reflect completed pickups from seeded sample records. Est. surplus diverted ({analytics?.estimated_surplus_meals_diverted ?? 0} meals) excludes promotional combos.
        </p>
      </div>

      <PageHeader
        eyebrow="Commercial & Operational Analytics"
        title="Analytics"
        description="Seven responsive Recharts views derived directly from SQLite reservations, pickups, and inventory."
        actions={
          <Button
            variant="danger"
            size="sm"
            disabled={resetting}
            onClick={onResetDemo}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            {resetting ? 'Resetting...' : 'Reset Demo DB'}
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Generating live charts from SQLite..." />
      ) : !analytics || !hasOrders ? (
        <EmptyState
          title="No reservation data to chart yet"
          description="Create or restore demo reservations to populate analytics."
          actionLabel="Reset Demo DB"
          onAction={onResetDemo}
        />
      ) : (
        <div className="space-y-6">
          {/* Row 1: Reservations over time + Revenue recovered */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                1. Reservations Over Time
              </h2>
              <p className="mb-4 text-xs text-[#8A847C]">Total reservations vs completed pickups (7 days)</p>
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
            </Card>

            <Card>
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                2. Revenue Recovered (Completed Pickups)
              </h2>
              <p className="mb-4 text-xs text-[#8A847C]">Actual discounted value earned by kitchens</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.daily_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: number) => [formatINR(v), 'Revenue Recovered']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue_recovered"
                      stroke="#1F1D1A"
                      fill="#1F1D1A"
                      fillOpacity={0.1}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Row 2: Student savings + Meal categories */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                3. Student Savings Over Time
              </h2>
              <p className="mb-4 text-xs text-[#8A847C]">Original minus LastCall price for completed pickups</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.daily_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: number) => [formatINR(v), 'Student Savings']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }}
                    />
                    <Bar dataKey="student_savings" fill="#15803D" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                4. Meal Categories
              </h2>
              <p className="mb-4 text-xs text-[#8A847C]">Revenue recovered by food category (completed pickups)</p>
              {analytics.category_breakdown.length === 0 ? (
                <EmptyState title="No collected categories yet" description="Complete a pickup to see category mix." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.category_breakdown}
                      layout="vertical"
                      margin={{ left: 16, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={106}
                        tick={{ fontSize: 11, fill: '#1F1D1A', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(v: number) => [formatINR(v), 'Revenue']}
                        contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }}
                      />
                      <Bar dataKey="revenue_recovered" radius={[0, 6, 6, 0]} maxBarSize={24}>
                        {analytics.category_breakdown.map((_, idx) => (
                          <Cell key={idx} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Row 3: Restaurant performance (full width) */}
          <Card>
            <h2 className="font-display text-base font-bold text-[#1F1D1A]">
              5. Restaurant Performance (Revenue Recovered vs Student Savings)
            </h2>
            <p className="mb-4 text-xs text-[#8A847C]">Comparison across all restaurant partners</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.leaderboard} margin={{ bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#5E5A54' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)}
                  />
                  <YAxis tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number, name: string) => [formatINR(v), name]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="revenue_recovered"
                    name="Revenue Recovered"
                    fill="#FC8019"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={30}
                  />
                  <Bar
                    dataKey="student_savings"
                    name="Student Savings"
                    fill="#15803D"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Row 4: Conversion Pie + Inventory Outcomes */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                    6. Reservation-to-Pickup Conversion
                  </h2>
                  <p className="text-xs text-[#8A847C]">Breakdown of all reservation statuses</p>
                </div>
                <span className="rounded-full bg-[#ECFDF3] border border-[#BBF7D0] px-2.5 py-1 text-xs font-bold text-[#15803D] tabular-nums">
                  {analytics.conversion_rate_percent}% converted
                </span>
              </div>
              {conversionSlices.length === 0 ? (
                <EmptyState title="No reservations yet" description="Outcomes will appear here." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={conversionSlices}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {conversionSlices.map((s) => (
                          <Cell key={s.key} fill={CONVERSION_COLORS[s.key] || '#94A3B8'} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <h2 className="font-display text-base font-bold text-[#1F1D1A]">
                7. Inventory & Collection Outcomes (Portions)
              </h2>
              <p className="mb-3 text-xs text-[#8A847C]">Lifecycle distribution of every meal portion in SQLite</p>
              {inventorySlices.length === 0 ? (
                <EmptyState title="No inventory tracked" description="Publish listings to track portions." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventorySlices}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#5E5A54' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }} />
                      <Bar dataKey="value" name="Portions" radius={[6, 6, 0, 0]} maxBarSize={42}>
                        {inventorySlices.map((s) => (
                          <Cell key={s.key} fill={INVENTORY_COLORS[s.key] || '#94A3B8'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
