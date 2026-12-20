import { useState } from 'react'
import { ShoppingBag, RefreshCw, Search } from 'lucide-react'
import type { Order } from '../../types'
import { formatINR, formatRelativeDate } from '../../lib/format'
import { OrderStatusBadge } from '../../components/StatusBadge'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui'

interface AdminReservationsProps {
  orders: Order[]
  loading: boolean
  error: string | null
  onRetry: () => void
}

export function AdminReservationsPage({
  orders,
  loading,
  error,
  onRetry,
}: AdminReservationsProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')

  const visible = orders.filter((o) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      o.reservation_id.toLowerCase().includes(q) ||
      o.pickup_code.toLowerCase().includes(q) ||
      o.user_name.toLowerCase().includes(q) ||
      o.listing_title.toLowerCase().includes(q) ||
      o.restaurant_name.toLowerCase().includes(q)
    const matchStatus = status === 'ALL' || o.status === status
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit Log"
        title="Reservations"
        description="Search reservations by ID, pickup code, student, meal, or outlet and filter by status."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        }
      />

      <Card padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A847C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Reservation ID, code, student, meal, or kitchen..."
            className="h-9.5 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] pl-10 pr-4 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
          />
        </div>
        <div className="no-scrollbar flex overflow-x-auto">
          <div className="inline-flex shrink-0 rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-0.5 text-xs font-semibold">
            {(
              [
                ['ALL', 'All'],
                ['CONFIRMED', 'Confirmed'],
                ['PENDING_PAYMENT', 'Unpaid'],
                ['COLLECTED', 'Collected'],
                ['CANCELLED', 'Cancelled'],
                ['EXPIRED', 'Expired'],
              ] as const
            ).map(([st, label]) => (
              <button
                key={st}
                onClick={() => setStatus(st)}
                className={`rounded-[9px] px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                  status === st ? 'bg-white text-[#1F1D1A] shadow-xs' : 'text-[#5E5A54]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading campus reservations..." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="No matching reservations"
          description="Try clearing search or picking a different status filter."
          actionLabel="Reset filters"
          onAction={() => {
            setSearch('')
            setStatus('ALL')
          }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E3DC] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                <tr>
                  <th className="px-5 py-3.5">Reservation ID</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Outlet / Meal</th>
                  <th className="px-4 py-3.5 text-right">Qty</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE6]">
                {visible.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-extrabold text-[#1F1D1A] whitespace-nowrap">
                      {o.reservation_id}
                      <div className="text-[10px] font-normal text-[#8A847C]">{o.pickup_code}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-[#1F1D1A]">
                      {o.user_name}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-[#1F1D1A]">{o.listing_title}</p>
                      <p className="text-[11px] text-[#8A847C]">{o.restaurant_name}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#5E5A54] tabular-nums">
                      {o.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-bold text-[#1F1D1A] tabular-nums">
                      {formatINR(o.total_amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right text-[11px] text-[#8A847C] whitespace-nowrap">
                      {formatRelativeDate(o.created_at)}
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
