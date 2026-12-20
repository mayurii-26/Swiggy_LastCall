import { useEffect, useState } from 'react'
import { Search, X, ArrowRight, Store, Utensils } from 'lucide-react'
import type { Listing, Restaurant } from '../../types'
import { api } from '../../lib/api'
import { formatINR } from '../../lib/format'

interface SearchModalProps {
  open: boolean
  onClose: () => void
  onSelectQuery: (query: string) => void
  onSelectRestaurant: (restaurant: Restaurant) => void
}

export function SearchModal({
  open,
  onClose,
  onSelectQuery,
  onSelectRestaurant,
}: SearchModalProps) {
  const [query, setQuery] = useState('')
  const [listings, setListings] = useState<Listing[]>([])
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    Promise.all([api.getListings({ active_only: false }), api.getRestaurants()])
      .then(([l, r]) => {
        if (!active) return
        setListings(l)
        setRestaurants(r)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const q = query.trim().toLowerCase()
  const matchedRestaurants = restaurants
    .filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q),
    )
    .slice(0, 4)

  const matchedListings = listings
    .filter(
      (l) =>
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.restaurant_name.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q),
    )
    .slice(0, 5)

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#1F1D1A]/40 px-4 pt-20 sm:pt-28"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E8E3DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSelectQuery(query.trim())
            onClose()
          }}
          className="flex items-center gap-3 border-b border-[#E8E3DC] px-4 py-3.5"
        >
          <Search className="h-4 w-4 shrink-0 text-[#8A847C]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surplus meals, surprise bags, or campus kitchens..."
            className="w-full bg-transparent text-sm text-[#1F1D1A] placeholder-[#8A847C] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[#8A847C] hover:text-[#1F1D1A]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden rounded border border-[#E8E3DC] bg-[#F3F0EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#5E5A54] sm:inline-block">
            ESC
          </kbd>
        </form>

        {/* Results */}
        <div className="max-h-[420px] overflow-y-auto p-2">
          {loading ? (
            <div className="p-8 text-center text-xs font-medium text-[#8A847C]">
              Searching campus inventory...
            </div>
          ) : matchedListings.length === 0 && matchedRestaurants.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#1F1D1A]">No results for “{query}”</p>
              <p className="mt-1 text-xs text-[#8A847C]">
                Try searching for biryani, bakery, chai, or pizza.
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-1">
              {matchedListings.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                    Surplus Meals
                  </p>
                  <div className="space-y-0.5">
                    {matchedListings.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => {
                          onSelectQuery(l.title)
                          onClose()
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#FAF8F5]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF4EA] text-[#FC8019]">
                            <Utensils className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1F1D1A]">
                              {l.title}
                            </p>
                            <p className="truncate text-xs text-[#8A847C]">
                              {l.restaurant_name} • {l.quantity_remaining} left
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#1F1D1A] tabular-nums">
                          {formatINR(l.discounted_price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedRestaurants.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                    Campus Kitchens
                  </p>
                  <div className="space-y-0.5">
                    {matchedRestaurants.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          onSelectRestaurant(r)
                          onClose()
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#FAF8F5]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3F0EB] text-[#5E5A54]">
                            <Store className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1F1D1A]">
                              {r.name}
                            </p>
                            <p className="truncate text-xs text-[#8A847C]">
                              {r.zone} • {r.cuisine}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#A8A095]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
