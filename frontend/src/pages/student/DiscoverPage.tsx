import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  Clock,
  Leaf,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  X,
  Flame,
  TrendingUp,
  Star,
} from 'lucide-react'
import type { Listing, Order, Restaurant, StudentImpact, User } from '../../types'
import { api } from '../../lib/api'
import { CATEGORIES, formatINR } from '../../lib/format'
import { CATEGORY_IMAGES, HERO_FOOD_IMAGE } from '../../lib/foodImages'
import type { CampusOption } from '../../lib/navigation'
import { DealCard } from '../../components/DealCard'
import { MealDetailModal } from '../../components/MealDetailModal'
import { Button, Card, EmptyState, ErrorState, FoodImage, SkeletonGrid } from '../../components/ui'

interface DiscoverPageProps {
  currentUser: User
  campus: CampusOption
  initialSearch?: string
  onClearInitialSearch?: () => void
  onNavigate: (route: string) => void
  notify: (type: 'success' | 'error', text: string) => void
  onDataChange: () => void
}

const PRICE_RANGES = [
  { id: 'all', label: 'Any Price', min: undefined, max: undefined },
  { id: 'under60', label: 'Under ₹60', min: undefined, max: 60 },
  { id: '60to100', label: '₹60 – ₹100', min: 60, max: 100 },
  { id: 'over100', label: '₹100+', min: 100, max: undefined },
] as const

const DEADLINE_OPTIONS = [
  { value: '', label: 'Any Deadline' },
  { value: '60', label: 'Within 1 hour' },
  { value: '120', label: 'Within 2 hours' },
  { value: '180', label: 'Within 3 hours' },
] as const

export function DiscoverPage({
  currentUser,
  campus,
  initialSearch = '',
  onClearInitialSearch,
  onNavigate,
  notify,
  onDataChange,
}: DiscoverPageProps) {
  const [listings, setListings] = useState<Listing[]>([])
  const [featured, setFeatured] = useState<Listing[]>([])
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [impact, setImpact] = useState<StudentImpact | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState(initialSearch)
  const [category, setCategory] = useState<string>('All')
  const [restaurantId, setRestaurantId] = useState<string>('')
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all')
  const [priceRangeId, setPriceRangeId] = useState<string>('all')
  const [deadlineMinutes, setDeadlineMinutes] = useState<string>('')
  const [availableNow, setAvailableNow] = useState(false)
  const [sort, setSort] = useState('discount')
  const [showFilters, setShowFilters] = useState(false)

  const [selectedListingId, setSelectedListingId] = useState<number | null>(null)
  const [, setTick] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch)
      onClearInitialSearch?.()
    }
  }, [initialSearch, onClearInitialSearch])

  useEffect(() => {
    api
      .getRestaurants()
      .then((list) => setRestaurants(list.filter((r) => r.is_active)))
      .catch(() => {})
  }, [])

  const loadMarketplace = useCallback(async () => {
    setLoading(true)
    setError(null)
    const range = PRICE_RANGES.find((p) => p.id === priceRangeId)
    try {
      const [lData, fData, iData] = await Promise.all([
        api.getListings({
          active_only: true,
          category,
          restaurant_id: restaurantId ? Number(restaurantId) : undefined,
          veg_only: dietFilter === 'all' ? undefined : dietFilter === 'veg',
          available_now: availableNow ? true : undefined,
          min_price: range?.min,
          max_price: range?.max,
          deadline_minutes: deadlineMinutes ? Number(deadlineMinutes) : undefined,
          search: search.trim() || undefined,
          sort,
        }),
        api.getListings({ active_only: true, featured_only: true, sort: 'ending_soon' }),
        api.getStudentImpact(currentUser.id),
      ])
      setListings(lData)
      setFeatured(fData)
      setImpact(iData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch surplus meals from server')
    } finally {
      setLoading(false)
    }
  }, [category, restaurantId, dietFilter, priceRangeId, deadlineMinutes, availableNow, search, sort, currentUser.id])

  useEffect(() => {
    loadMarketplace()
  }, [loadMarketplace])

  function resetFilters() {
    setSearch('')
    setCategory('All')
    setRestaurantId('')
    setDietFilter('all')
    setPriceRangeId('all')
    setDeadlineMinutes('')
    setAvailableNow(false)
    setSort('discount')
  }

  const activeFilterCount = [
    Boolean(search.trim()),
    category !== 'All',
    Boolean(restaurantId),
    dietFilter !== 'all',
    priceRangeId !== 'all',
    Boolean(deadlineMinutes),
    availableNow,
  ].filter(Boolean).length

  const firstName = currentUser.name.split(' ')[0]

  return (
    <div className="space-y-0">
      {/* ── HERO SECTION ─────────────────────────────────────── */}
      <section className="hero-gradient -mx-4 -mt-6 mb-6 px-4 py-10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 xl:rounded-3xl xl:mx-0 xl:mb-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            {/* Left: Text + Search */}
            <div className="space-y-5">
              {/* Campus badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FCD5B5] bg-white px-3.5 py-1.5 shadow-sm">
                <span className="urgency-dot h-2 w-2 rounded-full bg-[#FC8019]" />
                <span className="text-xs font-bold text-[#C25900]">{campus.name}</span>
              </div>

              <div>
                <h1 className="font-display text-4xl font-black leading-[1.08] tracking-tight text-[#1C1C1C] sm:text-5xl">
                  Hey {firstName}, <br />
                  <span className="text-[#FC8019]">rescue fresh meals</span>
                  <br />near campus tonight.
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#686B76]">
                  Freshly prepared surplus meals from campus kitchens at up to <strong className="text-[#1C1C1C]">66% off</strong>. Available only during each kitchen's closing window.
                </p>
              </div>

              {/* Hero search bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  document.getElementById('available-meals')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#93959F]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search biryani, bakery boxes, chai…"
                    className="h-12 w-full rounded-2xl border border-[#E9E2D8] bg-white pl-11 pr-10 text-[14px] text-[#1C1C1C] placeholder-[#93959F] shadow-sm transition focus:border-[#FC8019] focus:shadow-[0_0_0_3px_rgba(252,128,25,0.15)]"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#93959F] hover:bg-[#F3EEE9] hover:text-[#1C1C1C]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#FC8019] px-5 text-[14px] font-bold text-white shadow-[0_4px_14px_rgba(252,128,25,0.4)] transition hover:bg-[#E06D0C] hover:shadow-[0_6px_18px_rgba(252,128,25,0.48)] active:scale-[0.98]"
                >
                  Search
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Quick filter chips */}
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '🥗 Veg Only', action: () => setDietFilter('veg') },
                  { label: '⚡ Available Now', action: () => setAvailableNow(true) },
                  { label: '💰 Under ₹60', action: () => setPriceRangeId('under60') },
                  { label: '🔥 Best Discount', action: () => setSort('discount') },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={chip.action}
                    className="rounded-full border border-[#E9E2D8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1C1C] shadow-sm transition hover:border-[#FC8019]/50 hover:bg-[#FFF4EA] hover:text-[#C25900] cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Hero image + impact stats */}
            <div className="relative hidden lg:block">
              <div className="relative overflow-hidden rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.15)]">
                <FoodImage
                  src={HERO_FOOD_IMAGE}
                  alt="Fresh campus surplus meal spread"
                  className="h-72 w-full object-cover"
                />
                <div className="absolute inset-0 photo-scrim" />

                {/* Floating info card */}
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="rounded-2xl bg-white/95 backdrop-blur-sm p-3.5 shadow-lg border border-white/60">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#FC8019]">
                          Active Collection Windows
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-[#1C1C1C]">
                          Pickup only · 20:30 – 00:45
                        </p>
                      </div>
                      <button
                        onClick={() => onNavigate('reservations')}
                        className="rounded-xl bg-[#FC8019] px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-[#E06D0C] transition cursor-pointer"
                      >
                        {impact?.active_reservations ?? 0} Active
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating stat badges */}
              <div className="absolute -right-4 top-6 rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[#F0EBE4]">
                <p className="font-display text-xl font-black text-[#FC8019] tabular-nums">
                  {listings.length || '—'}
                </p>
                <p className="text-[11px] font-semibold text-[#686B76]">Active drops</p>
              </div>
              <div className="absolute -left-4 top-1/2 -translate-y-1/2 rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[#F0EBE4]">
                <p className="font-display text-xl font-black text-[#0F8A65] tabular-nums">
                  {formatINR(impact?.total_saved ?? 0)}
                </p>
                <p className="text-[11px] font-semibold text-[#686B76]">You've saved</p>
              </div>
            </div>
          </div>

          {/* Impact strip — full width, below hero content */}
          <div className="mt-8 grid grid-cols-3 gap-4 rounded-2xl bg-white/80 border border-white/80 p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4EA]">
                <ShoppingBag className="h-5 w-5 text-[#FC8019]" />
              </div>
              <div>
                <p className="font-display text-xl font-black text-[#1C1C1C] tabular-nums">
                  {impact?.meals_rescued ?? 0}
                </p>
                <p className="text-xs font-semibold text-[#686B76]">Meals rescued</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4EA]">
                <TrendingUp className="h-5 w-5 text-[#FC8019]" />
              </div>
              <div>
                <p className="font-display text-xl font-black text-[#1C1C1C] tabular-nums">
                  {formatINR(impact?.total_saved ?? 0)}
                </p>
                <p className="text-xs font-semibold text-[#686B76]">Total saved</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF3]">
                <Leaf className="h-5 w-5 text-[#0F8A65]" />
              </div>
              <div>
                <p className="font-display text-xl font-black text-[#0F8A65] tabular-nums">
                  {(impact?.co2_saved_kg ?? 0).toFixed(1)} kg
                </p>
                <p className="text-xs font-semibold text-[#686B76]">CO₂e avoided</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BADGES ─────────────────────────────────────── */}
      <div className="trust-strip -mx-4 px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="no-scrollbar flex items-center gap-6 overflow-x-auto">
            {[
              { icon: '🌱', label: 'Zero food waste' },
              { icon: '⚡', label: 'Real-time inventory' },
              { icon: '🔒', label: 'Secure pickup pass' },
              { icon: '💸', label: 'Up to 66% off' },
              { icon: '📍', label: 'Campus kitchens only' },
              { icon: '♻️', label: 'CO₂ impact tracked' },
            ].map((badge) => (
              <div key={badge.label} className="flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-[#686B76]">
                <span>{badge.icon}</span>
                <span>{badge.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-10 pt-8">

        {/* ── FEATURED DEALS ─────────────────────────────────── */}
        {featured.length > 0 && activeFilterCount === 0 && !loading && (
          <section className="space-y-5 fade-in">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#FC8019]">
                  <Flame className="h-3.5 w-3.5" />
                  Tonight's Best
                </p>
                <h2 className="mt-0.5 section-title">Featured LastCall Deals</h2>
              </div>
              <button
                onClick={() => document.getElementById('available-meals')?.scrollIntoView({ behavior: 'smooth' })}
                className="hidden shrink-0 items-center gap-1 text-xs font-bold text-[#FC8019] hover:underline sm:flex cursor-pointer"
              >
                See all <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 4).map((item) => (
                <DealCard
                  key={item.id}
                  listing={item}
                  featured
                  onSelect={(l) => setSelectedListingId(l.id)}
                />
              ))}
            </div>
          </section>
        )}

        {/* ── CATEGORY RAIL ──────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="section-title">What's available tonight</h2>
          <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2 pt-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className="cat-pill group"
                >
                  <div className={`cat-pill-img ${active ? 'active shadow-[0_4px_12px_rgba(252,128,25,0.28)]' : 'group-hover:border-[#FC8019]/40'}`}>
                    <FoodImage src={CATEGORY_IMAGES[cat]} alt={cat} className="h-full w-full" />
                  </div>
                  <span className={`cat-pill-label ${active ? 'text-[#FC8019] font-bold' : ''}`}>
                    {cat}
                  </span>
                  {active && (
                    <span className="h-1 w-1 rounded-full bg-[#FC8019]" />
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* ── AVAILABLE MEALS ─────────────────────────────────── */}
        <section id="available-meals" className="scroll-mt-24 space-y-5">
          {/* Section header */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#FC8019]">
                <Star className="h-3.5 w-3.5" />
                {campus.shortName}
              </p>
              <h2 className="mt-0.5 section-title">Available Meals</h2>
              <p className="mt-1 text-[13px] font-medium text-[#686B76]">
                {loading
                  ? 'Refreshing live inventory…'
                  : `${listings.length} active surplus meal${listings.length === 1 ? '' : 's'} · Pickup only during stated windows`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters((f) => !f)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition cursor-pointer ${
                  showFilters || activeFilterCount > 0
                    ? 'border-[#FC8019] bg-[#FFF4EA] text-[#C25900]'
                    : 'border-[#E9E2D8] bg-white text-[#686B76] hover:bg-[#F8F4F0]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-9 rounded-xl border border-[#E9E2D8] bg-white px-3 text-xs font-semibold text-[#1C1C1C] outline-none transition hover:border-[#FC8019]/40 cursor-pointer"
              >
                <option value="discount">Best Discount</option>
                <option value="ending_soon">Ending Soonest</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="newest">Newest Drops</option>
              </select>
            </div>
          </div>

          {/* Filter panel */}
          {showFilters && (
            <Card padding="sm" className="shadow-sm fade-in">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.07em] text-[#93959F]">
                    Restaurant
                  </label>
                  <select
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-3 text-xs font-semibold text-[#1C1C1C] outline-none transition focus:border-[#FC8019] focus:bg-white cursor-pointer"
                  >
                    <option value="">All Restaurants</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.07em] text-[#93959F]">
                    Price Range
                  </label>
                  <select
                    value={priceRangeId}
                    onChange={(e) => setPriceRangeId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-3 text-xs font-semibold text-[#1C1C1C] outline-none transition focus:border-[#FC8019] focus:bg-white cursor-pointer"
                  >
                    {PRICE_RANGES.map((pr) => (
                      <option key={pr.id} value={pr.id}>{pr.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.07em] text-[#93959F]">
                    Pickup Deadline
                  </label>
                  <select
                    value={deadlineMinutes}
                    onChange={(e) => setDeadlineMinutes(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-3 text-xs font-semibold text-[#1C1C1C] outline-none transition focus:border-[#FC8019] focus:bg-white cursor-pointer"
                  >
                    {DEADLINE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.07em] text-[#93959F]">
                    Dietary
                  </label>
                  <div className="grid h-10 grid-cols-3 rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] p-0.5 text-xs font-bold">
                    {([['all', 'All'], ['veg', '🥗 Veg'], ['nonveg', '🍖 Non-Veg']] as const).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => setDietFilter(val)}
                        className={`rounded-[9px] transition cursor-pointer text-[11px] ${
                          dietFilter === val
                            ? 'bg-white text-[#1C1C1C] shadow-sm'
                            : 'text-[#686B76] hover:text-[#1C1C1C]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EBE4] pt-3 mt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setAvailableNow((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      availableNow
                        ? 'border-[#BDECD5] bg-[#ECFDF3] text-[#0F8A65]'
                        : 'border-[#E9E2D8] bg-white text-[#686B76] hover:border-[#FC8019]/30'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${availableNow ? 'bg-[#0F8A65] urgency-dot' : 'bg-[#93959F]'}`} />
                    Available Now Only
                  </button>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#93959F]">
                    <Clock className="h-3 w-3" />
                    Expired & sold-out listings are hidden automatically
                  </span>
                </div>
                {activeFilterCount > 0 && (
                  <button
                    onClick={resetFilters}
                    className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            </Card>
          )}

          {/* Results */}
          {error ? (
            <ErrorState message={error} onRetry={loadMarketplace} />
          ) : loading ? (
            <SkeletonGrid count={6} />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title="No matching surplus meals available"
              description="Try adjusting your filters, or check back closer to closing time when kitchens publish new drops."
              actionLabel="Reset all filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 fade-in">
              {listings.map((item) => (
                <DealCard
                  key={item.id}
                  listing={item}
                  onSelect={(l) => setSelectedListingId(l.id)}
                />
              ))}
            </div>
          )}
        </section>

      </div>

      {selectedListingId !== null && (
        <MealDetailModal
          listingId={selectedListingId}
          userId={currentUser.id}
          onClose={() => setSelectedListingId(null)}
          onOrderUpdated={() => {
            loadMarketplace()
            onDataChange()
          }}
          notify={notify}
        />
      )}
    </div>
  )
}
