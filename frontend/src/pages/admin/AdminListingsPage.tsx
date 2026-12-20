import { useState } from 'react'
import { Search, ClipboardList } from 'lucide-react'
import type { Listing } from '../../types'
import { CATEGORIES, formatINR } from '../../lib/format'
import { getFoodImageUrl } from '../../lib/foodImages'
import { ListingStatusBadge, VegBadge } from '../../components/StatusBadge'
import { Card, EmptyState, ErrorState, FoodImage, LoadingState, PageHeader } from '../../components/ui'

interface AdminListingsProps {
  listings: Listing[]
  loading: boolean
  error: string | null
  onRetry: () => void
}

export function AdminListingsPage({ listings, loading, error, onRetry }: AdminListingsProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('ALL')
  const [surplusFilter, setSurplusFilter] = useState<'ALL' | 'SURPLUS' | 'PROMO'>('ALL')

  const filtered = listings.filter((l) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.restaurant_name.toLowerCase().includes(q) ||
      l.category.toLowerCase().includes(q)
    const matchCat = category === 'All' || l.category === category
    const matchStatus = status === 'ALL' || l.status === status
    const matchSurplus =
      surplusFilter === 'ALL' ||
      (surplusFilter === 'SURPLUS' && l.is_otherwise_unsold_surplus) ||
      (surplusFilter === 'PROMO' && !l.is_otherwise_unsold_surplus)
    return matchSearch && matchCat && matchStatus && matchSurplus
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus Inventory"
        title="Listings"
        description="Search active listings and distinguish otherwise-unsold surplus meals from promotional discounts."
      />

      <Card padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A847C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search meal, kitchen, or category..."
            className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] pl-10 pr-4 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Live</option>
          <option value="PAUSED">Paused</option>
          <option value="SOLD_OUT">Sold Out</option>
        </select>
        <select
          value={surplusFilter}
          onChange={(e) => setSurplusFilter(e.target.value as 'ALL' | 'SURPLUS' | 'PROMO')}
          className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none"
        >
          <option value="ALL">All Classifications</option>
          <option value="SURPLUS">Otherwise-Unsold Surplus</option>
          <option value="PROMO">Promo Discount Only</option>
        </select>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading campus listings..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No listings match your filter"
          description="Clear search or status filters to inspect all surplus drops."
          actionLabel="Reset filters"
          onAction={() => {
            setSearch('')
            setCategory('All')
            setStatus('ALL')
            setSurplusFilter('ALL')
          }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E3DC] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                <tr>
                  <th className="px-5 py-3.5">Meal</th>
                  <th className="px-4 py-3.5">Kitchen</th>
                  <th className="px-4 py-3.5">Classification</th>
                  <th className="px-4 py-3.5 text-right">Price</th>
                  <th className="px-4 py-3.5 text-right">Stock</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE6]">
                {filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FoodImage
                          src={l.image_url || getFoodImageUrl(l.title, l.category)}
                          alt={l.title}
                          className="h-10 w-12 shrink-0 rounded-lg"
                        />
                        <div className="flex items-center gap-2 min-w-0">
                          <VegBadge isVeg={l.is_veg} />
                          <span className="truncate font-semibold text-[#1F1D1A]">{l.title}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#5E5A54]">
                      {l.restaurant_name}
                      <div className="text-[11px] text-[#8A847C]">{l.restaurant_zone}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          l.is_otherwise_unsold_surplus
                            ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                            : 'border-[#E8E3DC] bg-[#F3F0EB] text-[#5E5A54]'
                        }`}
                      >
                        {l.is_otherwise_unsold_surplus ? 'Unsold Surplus' : 'Promo Only'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#1F1D1A] tabular-nums whitespace-nowrap">
                      {formatINR(l.discounted_price)}{' '}
                      <span className="text-[11px] font-semibold text-[#C25900]">
                        ({l.discount_percent}% off)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#5E5A54] tabular-nums">
                      {l.quantity_remaining}/{l.quantity_total}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <ListingStatusBadge status={l.status} />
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
