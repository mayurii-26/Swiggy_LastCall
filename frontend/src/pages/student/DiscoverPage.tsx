import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  Clock,
  Info,
  Leaf,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  X,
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

  // Filters
  const [search, setSearch] = useState(initialSearch)
  const [category, setCategory] = useState<string>('All')
  const [restaurantId, setRestaurantId] = useState<string>('')
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all')
  const [priceRangeId, setPriceRangeId] = useState<string>('all')
  const [deadlineMinutes, setDeadlineMinutes] = useState<string>('')
  const [availableNow, setAvailableNow] = useState(false)
  const [sort, setSort] = useState('discount')
  const [showFilters, setShowFilters] = useState(true)

  const [selectedListingId, setSelectedListingId] = useState<number | null>(null)
  const [, setTick] = useState(0)

  // Keep countdown timers fresh every 30s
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
        api.getListings({
          active_only: true,
          featured_only: true,
          sort: 'ending_soon',
        }),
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
  }, [
    category,
    restaurantId,
    dietFilter,
    priceRangeId,
    deadlineMinutes,
    availableNow,
    search,
    sort,
    currentUser.id,
  ])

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
    <div className="space-y-8">
      {/* Subtle Campus Feed Notice */}
      <div className="flex items-center gap-2 rounded-xl border border-[#EFECE6] bg-white/80 px-3.5 py-2 text-[11px] text-[#8A847C]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
        <p>
          Showing seeded sample campus listings. Payments at checkout are simulated with no real charge.
        </p>
      </div>

      {/* Welcome Section + Selected Campus */}
      <section className="overflow-hidden rounded-3xl border border-[#E8E3DC] bg-white">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-9">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FCD5B5] bg-[#FFF4EA] px-3 py-1 text-xs font-semibold text-[#C25900]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FC8019]" />
                {campus.name}
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#1F1D1A] sm:text-4xl">
                Hey {firstName}, rescue fresh meals near campus tonight.
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#5E5A54]">
                Discover freshly prepared surplus meals from nearby campus kitchens at up to 66% off. Available strictly during each kitchen’s closing collection window.
              </p>

              {/* Prominent Welcome Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  document.getElementById('available-meals')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="mt-5 flex flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A847C]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search biryani, bakery boxes, chai, or restaurant..."
                    className="h-11 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] pl-10 pr-9 text-sm text-[#1F1D1A] placeholder-[#8A847C] outline-none transition focus:border-[#FC8019] focus:bg-white"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A847C] hover:text-[#1F1D1A]"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <Button
                  type="submit"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Explore Drops
                </Button>
              </form>
            </div>

            {/* Personal Impact Strip */}
            <div className="mt-7 grid grid-cols-3 gap-4 border-t border-[#F0ECE6] pt-4">
              <div>
                <p className="font-display text-xl font-bold text-[#1F1D1A] tabular-nums">
                  {impact?.meals_rescued ?? 0}
                </p>
                <p className="text-xs font-medium text-[#8A847C]">Meals rescued</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#1F1D1A] tabular-nums">
                  {formatINR(impact?.total_saved ?? 0)}
                </p>
                <p className="text-xs font-medium text-[#8A847C]">Total saved</p>
              </div>
              <div>
                <p className="inline-flex items-center gap-1 font-display text-xl font-bold text-[#15803D] tabular-nums">
                  <Leaf className="h-4 w-4" />
                  {(impact?.co2_saved_kg ?? 0).toFixed(1)} kg
                </p>
                <p className="text-xs font-medium text-[#8A847C]">CO₂e avoided</p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5">
            <FoodImage
              src={HERO_FOOD_IMAGE}
              alt="Fresh campus surplus meal spread"
              className="h-full w-full"
            />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-[#E8E3DC] bg-white/95 px-4 py-3 shadow-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FC8019]">
                  Active Collection Windows
                </p>
                <p className="text-sm font-bold text-[#1F1D1A]">Pickup only • 20:30 – 00:45</p>
              </div>
              <button
                onClick={() => onNavigate('reservations')}
                className="rounded-lg bg-[#FFF4EA] border border-[#FCD5B5] px-2.5 py-1 text-xs font-bold text-[#C25900] hover:bg-[#FFE9D6] cursor-pointer"
              >
                {impact?.active_reservations ?? 0} Active
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured LastCall Deals (live from backend featured_only=true) */}
      {featured.length > 0 && activeFilterCount === 0 && !loading && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#FC8019]">
                <Sparkles className="h-3.5 w-3.5" />
                Top Picks Tonight
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[#1F1D1A] sm:text-2xl">
                Featured LastCall Deals
              </h2>
            </div>
            <p className="hidden text-xs font-medium text-[#8A847C] sm:block">
              Click any meal for ingredients, allergens & collection details
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Food Category Visual Rail */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#1F1D1A]">Browse by category</h2>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl border px-2.5 py-2 pr-4 transition cursor-pointer ${
                  active
                    ? 'border-[#FC8019] bg-[#FFF4EA]'
                    : 'border-[#E8E3DC] bg-white hover:border-[#D6CFC5]'
                }`}
              >
                <FoodImage
                  src={CATEGORY_IMAGES[cat]}
                  alt={cat}
                  className="h-9 w-9 shrink-0 rounded-xl"
                />
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    active ? 'text-[#C25900]' : 'text-[#1F1D1A]'
                  }`}
                >
                  {cat}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Available Meals Near Campus + Full Filter Panel */}
      <section id="available-meals" className="scroll-mt-20 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F1D1A] sm:text-2xl">
              Available Meals
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#5E5A54]">
              {loading
                ? 'Refreshing live inventory...'
                : `${listings.length} active, non-expired meal${listings.length === 1 ? '' : 's'} • Pickup only during stated windows`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((f) => !f)}
              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
            >
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </Button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-8 rounded-lg border border-[#E8E3DC] bg-white px-2.5 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019]"
              aria-label="Sort meals"
            >
              <option value="discount">Highest Discount</option>
              <option value="ending_soon">Ending Soonest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Drops</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <Card padding="sm" className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Restaurant Filter */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                  Restaurant
                </label>
                <select
                  value={restaurantId}
                  onChange={(e) => setRestaurantId(e.target.value)}
                  className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019] focus:bg-white"
                >
                  <option value="">All Restaurants</option>
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range Filter */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                  Price Range
                </label>
                <select
                  value={priceRangeId}
                  onChange={(e) => setPriceRangeId(e.target.value)}
                  className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019] focus:bg-white"
                >
                  {PRICE_RANGES.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pickup Deadline Filter */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                  Pickup Deadline
                </label>
                <select
                  value={deadlineMinutes}
                  onChange={(e) => setDeadlineMinutes(e.target.value)}
                  className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019] focus:bg-white"
                >
                  {DEADLINE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Veg / Non-Veg Filter */}
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                  Dietary Preference
                </label>
                <div className="grid h-9.5 grid-cols-3 rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-0.5 text-xs font-semibold">
                  {(
                    [
                      ['all', 'All'],
                      ['veg', 'Veg'],
                      ['nonveg', 'Non-Veg'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      onClick={() => setDietFilter(val)}
                      className={`rounded-[9px] transition cursor-pointer ${
                        dietFilter === val
                          ? 'bg-white text-[#1F1D1A] shadow-xs'
                          : 'text-[#5E5A54] hover:text-[#1F1D1A]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE6] pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setAvailableNow((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    availableNow
                      ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                      : 'border-[#E8E3DC] bg-white text-[#5E5A54] hover:border-[#D6CFC5]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      availableNow ? 'bg-[#15803D]' : 'bg-[#A8A095]'
                    }`}
                  />
                  Available Now
                </button>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#8A847C]">
                  <Clock className="h-3 w-3" />
                  Expired & sold-out listings are automatically hidden
                </span>
              </div>

              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Reset all filters
                </Button>
              )}
            </div>
          </Card>
        )}

        {error ? (
          <ErrorState message={error} onRetry={loadMarketplace} />
        ) : loading ? (
          <SkeletonGrid count={6} />
        ) : listings.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="No matching surplus meals available"
            description="Try adjusting your price range, pickup deadline, or restaurant filter to see other active drops."
            actionLabel="Reset all filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
