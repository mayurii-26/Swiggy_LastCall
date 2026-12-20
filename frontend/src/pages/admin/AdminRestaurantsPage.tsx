import { useState } from 'react'
import { Search, Star, Store } from 'lucide-react'
import type { Restaurant } from '../../types'
import { formatINR, ZONES } from '../../lib/format'
import { RESTAURANT_IMAGES, HERO_FOOD_IMAGE } from '../../lib/foodImages'
import { Button, Card, EmptyState, ErrorState, FoodImage, LoadingState, PageHeader } from '../../components/ui'

interface AdminRestaurantsProps {
  restaurants: Restaurant[]
  loading: boolean
  error: string | null
  onRetry: () => void
  onToggleActive: (r: Restaurant) => void
}

export function AdminRestaurantsPage({
  restaurants,
  loading,
  error,
  onRetry,
  onToggleActive,
}: AdminRestaurantsProps) {
  const [search, setSearch] = useState('')
  const [zone, setZone] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL')

  const filtered = restaurants.filter((r) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.cuisine.toLowerCase().includes(q) ||
      r.zone.toLowerCase().includes(q)
    const matchZone = zone === 'All' || r.zone === zone
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && r.is_active) ||
      (statusFilter === 'PAUSED' && !r.is_active)
    return matchSearch && matchZone && matchStatus
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Partner Directory"
        title="Restaurants"
        description="Search restaurant partners, filter by zone or status, and toggle marketplace availability."
      />

      <Card padding="sm" className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A847C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search kitchen name, cuisine, or zone..."
            className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] pl-10 pr-4 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
          />
        </div>
        <select
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none"
        >
          {ZONES.map((z) => (
            <option key={z} value={z}>
              {z === 'All' ? 'All Zones' : z}
            </option>
          ))}
        </select>
        <div className="inline-flex h-9.5 rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-0.5 text-xs font-semibold">
          {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-[9px] px-3 transition cursor-pointer ${
                statusFilter === st ? 'bg-white text-[#1F1D1A] shadow-xs' : 'text-[#5E5A54]'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Paused'}
            </button>
          ))}
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading partner restaurants..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Store className="h-6 w-6" />}
          title="No matching restaurants"
          description="Try clearing search, zone, or status filters."
          actionLabel="Reset filters"
          onAction={() => {
            setSearch('')
            setZone('All')
            setStatusFilter('ALL')
          }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E3DC] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                <tr>
                  <th className="px-5 py-3.5">Restaurant Partner</th>
                  <th className="px-4 py-3.5">Zone & Hours</th>
                  <th className="px-4 py-3.5 text-right">Rating</th>
                  <th className="px-4 py-3.5 text-right">Live Drops</th>
                  <th className="px-4 py-3.5 text-right">Meals Collected</th>
                  <th className="px-4 py-3.5 text-right">Revenue Recovered</th>
                  <th className="px-5 py-3.5 text-right">Status & Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE6]">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FoodImage
                          src={RESTAURANT_IMAGES[r.name] || HERO_FOOD_IMAGE}
                          alt={r.name}
                          className="h-10 w-12 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1F1D1A]">{r.name}</p>
                          <p className="text-xs text-[#8A847C]">{r.cuisine}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5E5A54]">
                      <div className="font-semibold text-[#1F1D1A]">{r.zone}</div>
                      <div className="text-[11px] text-[#8A847C]">Closes {r.closing_time}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F1D1A]">
                        <Star className="h-3.5 w-3.5 fill-[#15803D] text-[#15803D]" />
                        {r.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#1F1D1A] tabular-nums">
                      {r.active_listings_count}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#5E5A54] tabular-nums">
                      {r.total_meals_rescued}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-bold text-[#15803D] tabular-nums">
                      {formatINR(r.revenue_recovered)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Button
                        variant={r.is_active ? 'outline' : 'primary'}
                        size="sm"
                        onClick={() => onToggleActive(r)}
                      >
                        {r.is_active ? 'Active • Pause' : 'Paused • Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
