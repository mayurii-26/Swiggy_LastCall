import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import type {
  IntelligenceRecommendation,
  Listing,
  PartnerAnalytics,
  Restaurant,
  User,
} from '../../types'
import { api } from '../../lib/api'
import { CATEGORIES, formatINR } from '../../lib/format'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui'

interface LastCallIntelligenceProps {
  currentUser: User
  restaurants: Restaurant[]
  selectedRestaurant: Restaurant | null
  onSelectRestaurantId: (id: number) => void
  listings: Listing[]
  analytics: PartnerAnalytics | null
  loading: boolean
  error: string | null
  onRetry: () => void
  onApplyToExisting: (listing: Listing, rec: IntelligenceRecommendation) => void
  onApplyToNew: (rec: IntelligenceRecommendation) => void
}

function RiskBadge({ risk }: { risk: IntelligenceRecommendation['surplus_risk'] }) {
  const styles = {
    CRITICAL: 'border-[#F2C6C2] bg-[#FEF3F2] text-[#B42318]',
    HIGH: 'border-[#FCD5B5] bg-[#FFF4EA] text-[#C25900]',
    MODERATE: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    LOW: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]',
  }[risk]

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${styles}`}
    >
      {risk === 'CRITICAL' && <AlertTriangle className="h-3 w-3" />}
      {risk} Risk
    </span>
  )
}

export function LastCallIntelligencePage({
  currentUser,
  restaurants,
  selectedRestaurant,
  onSelectRestaurantId,
  listings,
  analytics,
  loading,
  error,
  onRetry,
  onApplyToExisting,
  onApplyToNew,
}: LastCallIntelligenceProps) {
  const [recs, setRecs] = useState<IntelligenceRecommendation[]>([])
  const [recsLoading, setRecsLoading] = useState(false)
  const [recsError, setRecsError] = useState<string | null>(null)

  // What-If Simulator inputs
  const [simTitle, setSimTitle] = useState('Evening Veg Pulao Batch')
  const [simCategory, setSimCategory] = useState('Bowls & Meals')
  const [simPrice, setSimPrice] = useState('180')
  const [simPrepared, setSimPrepared] = useState('16')
  const [simSold, setSimSold] = useState('8')
  const [simRemaining, setSimRemaining] = useState('8')
  const [simMinutes, setSimMinutes] = useState('55')
  const [simResult, setSimResult] = useState<IntelligenceRecommendation | null>(null)
  const [simRunning, setSimRunning] = useState(false)

  const loadRecommendations = useCallback(async () => {
    if (!selectedRestaurant) return
    setRecsLoading(true)
    setRecsError(null)
    try {
      const data = await api.getPartnerIntelligence(selectedRestaurant.id)
      setRecs(data)
    } catch (err) {
      setRecsError(err instanceof Error ? err.message : 'Unable to compute recommendations')
    } finally {
      setRecsLoading(false)
    }
  }, [selectedRestaurant])

  useEffect(() => {
    loadRecommendations()
  }, [loadRecommendations])

  async function runSimulator(e?: React.FormEvent) {
    e?.preventDefault()
    const prepared = Math.max(1, Number(simPrepared) || 1)
    const sold = Math.max(0, Math.min(prepared, Number(simSold) || 0))
    const remaining = Math.max(0, Math.min(prepared - sold, Number(simRemaining) || 0))
    setSimRemaining(String(remaining))
    setSimRunning(true)
    try {
      const res = await api.recommendSurplus({
        title: simTitle.trim() || 'Custom Meal Batch',
        category: simCategory,
        original_price: Math.max(1, Number(simPrice) || 100),
        quantity_prepared: prepared,
        quantity_sold: sold,
        remaining_quantity: remaining,
        minutes_until_deadline: Math.max(1, Math.min(720, Number(simMinutes) || 60)),
      })
      setSimResult(res)
    } catch {
      // ignore invalid interim input
    } finally {
      setSimRunning(false)
    }
  }

  useEffect(() => {
    runSimulator()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      {/* Transparent rule-based engine disclosure */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#FCD5B5] bg-[#FFF4EA] px-4 py-3 text-xs text-[#5E5A54]">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FC8019]" />
          <p>
            <strong className="text-[#1F1D1A]">Rule-based prototype engine:</strong> Recommendations use transparent pricing rules and seeded historical data (not a trained production AI model or live Swiggy order history). Safe collection deadlines are never extended.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FCD5B5] bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C25900]">
          <Store className="h-3 w-3" />
          {currentUser.name}
        </span>
      </div>

      <PageHeader
        eyebrow="Smart Surplus & Pricing Assistant"
        title="LastCall Intelligence"
        description="Identify surplus risk, choose safe LastCall quantities and discounts, and apply recommendations straight to your listing form."
        actions={
          <>
            <select
              value={selectedRestaurant?.id ?? ''}
              onChange={(e) => onSelectRestaurantId(Number(e.target.value))}
              className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019]"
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
              onClick={() => {
                loadRecommendations()
                onRetry()
              }}
              leftIcon={
                <RefreshCw className={`h-3.5 w-3.5 ${recsLoading ? 'animate-spin' : ''}`} />
              }
            >
              Recalculate
            </Button>
          </>
        }
      />

      {/* Section 1: Live Outlet Meal Recommendations */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F1D1A]">
              Live Recommendations for {selectedRestaurant?.name}
            </h2>
            <p className="text-xs text-[#5E5A54]">
              Sorted by surplus urgency • Click Apply to populate quantity & discount into the edit form
            </p>
          </div>
        </div>

        {recsError ? (
          <ErrorState message={recsError} onRetry={loadRecommendations} />
        ) : recsLoading ? (
          <LoadingState label="Running surplus pricing rules..." />
        ) : recs.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="No active non-expired meals with stock"
            description="Create a surplus listing or test a custom batch using the What-If Surplus Calculator below."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {recs.map((rec) => {
              const matchedListing = listings.find((l) => l.id === rec.listing_id)
              return (
                <Card key={`${rec.listing_id}-${rec.title}`} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#8A847C]">{rec.category}</p>
                        <h3 className="font-display text-base font-bold text-[#1F1D1A]">
                          {rec.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <RiskBadge risk={rec.surplus_risk} />
                      </div>
                    </div>

                    {/* Clear illustrative-style recommendation sentence */}
                    <p className="rounded-xl border border-[#F0ECE6] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#1F1D1A]">
                      “{rec.summary}”
                    </p>

                    {/* Metric Strip */}
                    {matchedListing && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F5] px-3 py-1.5 text-[11px] font-medium text-[#5E5A54]">
                        <span>
                          Current listing: <strong className="text-[#1F1D1A]">{formatINR(matchedListing.discounted_price)}</strong> ({matchedListing.discount_percent}% off • {matchedListing.quantity_remaining} left)
                        </span>
                        {rec.recommended_discounted_price < matchedListing.discounted_price ? (
                          <span className="font-bold text-[#C25900]">Deeper markdown suggested</span>
                        ) : (
                          <span className="font-bold text-[#15803D]">Current price already competitive</span>
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#E8E3DC] bg-white p-3 text-center">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                          Rec. Qty
                        </p>
                        <p className="mt-0.5 font-display text-lg font-bold text-[#1F1D1A] tabular-nums">
                          {rec.recommended_listing_quantity}
                          <span className="text-xs font-medium text-[#8A847C]">
                            /{rec.remaining_quantity}
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#FC8019]">
                          Rec. Discount
                        </p>
                        <p className="mt-0.5 font-display text-lg font-bold text-[#C25900] tabular-nums">
                          {rec.recommended_discount_percent}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#15803D]">
                          Rec. Price
                        </p>
                        <p className="mt-0.5 font-display text-lg font-bold text-[#15803D] tabular-nums">
                          {formatINR(rec.recommended_discounted_price)}
                        </p>
                      </div>
                    </div>

                    {/* Timing + Demand */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF4EA] border border-[#FCD5B5] px-2.5 py-1 font-semibold text-[#1F1D1A]">
                        <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
                        {rec.recommended_release_time}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3F0EB] px-2.5 py-1 font-semibold text-[#5E5A54]">
                        <TrendingUp className="h-3.5 w-3.5" />
                        {rec.expected_demand_category} demand
                      </span>
                    </div>

                    {/* Transparent Reasoning */}
                    <div className="space-y-1 border-t border-[#F0ECE6] pt-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8A847C]">
                        Rule Reasoning
                      </p>
                      <ul className="space-y-1 text-[11px] leading-relaxed text-[#5E5A54]">
                        {rec.reasoning_points.map((pt, i) => (
                          <li key={i} className="flex gap-1.5">
                            <span className="text-[#FC8019]">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#F0ECE6] pt-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Est. recovery: {formatINR(rec.estimated_revenue_recovery)}
                    </span>
                    <Button
                      size="sm"
                      disabled={!matchedListing}
                      onClick={() => matchedListing && onApplyToExisting(matchedListing, rec)}
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Apply Recommendation
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* Section 2: Interactive What-If Surplus Simulator */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#FC8019]">
              <Calculator className="h-3.5 w-3.5" />
              What-If Surplus Simulator
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#1F1D1A]">
              Evaluate a meal batch before publishing
            </h2>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={runSimulator} className="space-y-3 lg:col-span-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#5E5A54]">Meal Name</label>
                <input
                  type="text"
                  value={simTitle}
                  onChange={(e) => setSimTitle(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Category</label>
                <select
                  value={simCategory}
                  onChange={(e) => setSimCategory(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold outline-none focus:border-[#FC8019]"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Original Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={simPrice}
                  onChange={(e) => setSimPrice(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Qty Prepared</label>
                <input
                  type="number"
                  min="1"
                  value={simPrepared}
                  onChange={(e) => setSimPrepared(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Qty Already Sold</label>
                <input
                  type="number"
                  min="0"
                  value={simSold}
                  onChange={(e) => {
                    const sold = Math.max(0, Number(e.target.value) || 0)
                    const prep = Math.max(1, Number(simPrepared) || 1)
                    setSimSold(e.target.value)
                    setSimRemaining(String(Math.max(0, prep - sold)))
                  }}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Remaining Qty</label>
                <input
                  type="number"
                  min="0"
                  value={simRemaining}
                  onChange={(e) => setSimRemaining(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">
                  Mins Until Safe Deadline
                </label>
                <input
                  type="number"
                  min="5"
                  max="720"
                  value={simMinutes}
                  onChange={(e) => setSimMinutes(e.target.value)}
                  className="mt-1 h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
            </div>
            <Button type="submit" disabled={simRunning} className="w-full">
              {simRunning ? 'Calculating...' : 'Generate Recommendation'}
            </Button>
          </form>

          <div className="lg:col-span-6">
            {simResult ? (
              <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <RiskBadge risk={simResult.surplus_risk} />
                    <span className="text-[11px] font-semibold text-[#5E5A54]">
                      Potential surplus: <strong>{simResult.potential_surplus_quantity}</strong>
                    </span>
                  </div>
                  <p className="text-sm font-bold leading-snug text-[#1F1D1A]">
                    {simResult.summary}
                  </p>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-white border border-[#E8E3DC] p-3 text-center">
                    <div>
                      <p className="text-[10px] font-semibold text-[#8A847C]">List Qty</p>
                      <p className="font-display text-lg font-bold text-[#1F1D1A] tabular-nums">
                        {simResult.recommended_listing_quantity}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-[#FC8019]">Discount</p>
                      <p className="font-display text-lg font-bold text-[#C25900] tabular-nums">
                        {simResult.recommended_discount_percent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-[#15803D]">Price</p>
                      <p className="font-display text-lg font-bold text-[#15803D] tabular-nums">
                        {formatINR(simResult.recommended_discounted_price)}
                      </p>
                    </div>
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54]">
                    <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
                    {simResult.recommended_release_time}
                  </p>
                </div>
                <Button
                  size="md"
                  className="w-full"
                  disabled={simResult.recommended_listing_quantity <= 0}
                  onClick={() => onApplyToNew(simResult)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Apply to New Listing
                </Button>
              </div>
            ) : (
              <EmptyState
                title="Run the simulator"
                description="Enter batch details to preview surplus risk, pricing, and release timing."
              />
            )}
          </div>
        </div>
      </Card>

      {/* Historical Demo Trend */}
      {!error && !loading && (
        <Card>
          <h2 className="font-display text-base font-bold text-[#1F1D1A]">
            Historical Demand Trend (7 Days)
          </h2>
          <p className="mb-4 text-xs text-[#8A847C]">
            Seeded historical data powering rule-based demand estimates
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.daily_trend ?? []}>
                <defs>
                  <linearGradient id="partnerIntelArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FC8019" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#FC8019" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#8A847C' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E8E3DC' }} />
                <Area
                  type="monotone"
                  dataKey="meals_rescued"
                  name="Meals"
                  stroke="#FC8019"
                  strokeWidth={2.5}
                  fill="url(#partnerIntelArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  )
}
