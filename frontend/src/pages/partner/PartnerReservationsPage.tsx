import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  XCircle,
} from 'lucide-react'
import type { Order, Restaurant, User } from '../../types'
import { api } from '../../lib/api'
import { formatINR, formatRelativeDate } from '../../lib/format'
import { OrderStatusBadge } from '../../components/StatusBadge'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui'

interface PartnerReservationsProps {
  currentUser: User
  restaurants: Restaurant[]
  selectedRestaurant: Restaurant | null
  onSelectRestaurantId: (id: number) => void
  orders: Order[]
  loading: boolean
  error: string | null
  onRetry: () => void
  onCollect: (order: Order, enteredCode?: string) => void
  onCancel: (order: Order) => void
}

type FilterStatus = 'ALL' | 'CONFIRMED' | 'PENDING_PAYMENT' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED'

export function PartnerReservationsPage({
  currentUser,
  restaurants,
  selectedRestaurant,
  onSelectRestaurantId,
  orders,
  loading,
  error,
  onRetry,
  onCollect,
  onCancel,
}: PartnerReservationsProps) {
  const [filter, setFilter] = useState<FilterStatus>('ALL')
  const [mode, setMode] = useState<'qr' | 'manual'>('qr')
  const [verifyInput, setVerifyInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState<{
    ok: boolean
    message: string
    order?: Order
    previewOnly?: boolean
  } | null>(null)

  const visible = filter === 'ALL' ? orders : orders.filter((o) => o.status === filter)

  async function runVerify(dryRun: boolean, overrideValue?: string, overrideMode?: 'qr' | 'manual') {
    const val = (overrideValue ?? verifyInput).trim()
    if (!val) {
      setVerifyResult({
        ok: false,
        message: 'Paste a QR verification token or enter a Reservation ID / Pickup Code.',
      })
      return
    }
    const useMode = overrideMode ?? mode
    setVerifying(true)
    setVerifyResult(null)
    try {
      const res = await api.verifyOrder({
        token: useMode === 'qr' ? val : undefined,
        reservation_ref: useMode === 'manual' ? val : undefined,
        restaurant_id: selectedRestaurant?.id,
        dry_run: dryRun,
      })
      setVerifyResult({
        ok: true,
        message: res.message,
        order: res.order,
        previewOnly: dryRun,
      })
      if (!dryRun) {
        setVerifyInput('')
        onRetry()
      }
    } catch (err) {
      setVerifyResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Verification rejected',
      })
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FCD5B5] bg-[#FFF4EA] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#1F1D1A]">
          <Store className="h-4 w-4 text-[#FC8019]" />
          <span>
            <strong>{currentUser.name}</strong> • Counter terminal for{' '}
            <strong>{selectedRestaurant?.name || 'outlet'}</strong>
          </span>
        </div>
        <span className="rounded-full bg-white border border-[#FCD5B5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C25900]">
          Single-Pickup Lock Active
        </span>
      </div>

      <PageHeader
        eyebrow="Counter Verification"
        title="Reservations & QR Pickup"
        description="Verify a student's QR pass token or use manual Reservation ID fallback if camera scanning is unavailable."
        actions={
          <>
            <select
              value={selectedRestaurant?.id ?? ''}
              onChange={(e) => {
                setVerifyResult(null)
                onSelectRestaurantId(Number(e.target.value))
              }}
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
              onClick={onRetry}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </>
        }
      />

      {/* Dedicated Counter Verification Panel */}
      <Card className="space-y-4 border-[#FCD5B5] bg-[#FFFBF7]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1D1A]">
              Verify Pickup Pass
            </h2>
            <p className="text-xs text-[#5E5A54]">
              Enforces outlet match, paid/confirmed status, deadline, and single-pickup lock on the backend.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#E8E3DC] bg-white p-0.5 text-xs font-semibold">
            <button
              onClick={() => {
                setMode('qr')
                setVerifyResult(null)
              }}
              className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 transition cursor-pointer ${
                mode === 'qr' ? 'bg-[#1F1D1A] text-white' : 'text-[#5E5A54]'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Token
            </button>
            <button
              onClick={() => {
                setMode('manual')
                setVerifyResult(null)
              }}
              className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 transition cursor-pointer ${
                mode === 'manual' ? 'bg-[#1F1D1A] text-white' : 'text-[#5E5A54]'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              Manual ID Fallback
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            runVerify(false)
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            placeholder={
              mode === 'qr'
                ? 'Scan or paste QR payload (lastcall://verify?t=lcq_...)'
                : 'Enter Reservation ID (RES-LC-4821) or Pickup Code (LC-4821)'
            }
            className="h-10.5 flex-1 rounded-xl border border-[#E8E3DC] bg-white px-3.5 font-mono text-xs text-[#1F1D1A] placeholder-[#8A847C] outline-none focus:border-[#FC8019]"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={verifying}
              onClick={() => runVerify(true)}
            >
              Check Pass
            </Button>
            <Button
              type="submit"
              variant="success"
              disabled={verifying}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              {verifying ? 'Verifying...' : 'Verify & Collect'}
            </Button>
          </div>
        </form>

        {verifyResult && (
          <div
            className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              verifyResult.ok
                ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#14532D]'
                : 'border-[#F2C6C2] bg-[#FEF3F2] text-[#912018]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {verifyResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
              ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]" />
              )}
              <div className="text-xs sm:text-sm">
                <p className="font-bold">{verifyResult.message}</p>
                {verifyResult.order && (
                  <p className="mt-0.5 text-xs opacity-90">
                    {verifyResult.order.reservation_id} • {verifyResult.order.user_name} •{' '}
                    {verifyResult.order.quantity}× {verifyResult.order.listing_title} (
                    {formatINR(verifyResult.order.total_amount)})
                  </p>
                )}
              </div>
            </div>
            {verifyResult.ok && verifyResult.previewOnly && verifyResult.order && (
              <Button
                variant="success"
                size="sm"
                onClick={() => runVerify(false, verifyResult.order!.qr_token, 'qr')}
              >
                Confirm Handover
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Filter Tabs */}
      <div className="no-scrollbar flex overflow-x-auto pb-1">
        <div className="inline-flex shrink-0 rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-1 text-xs font-semibold">
          {(
            [
              ['ALL', 'All'],
              ['CONFIRMED', 'Ready for Pickup'],
              ['PENDING_PAYMENT', 'Awaiting Payment'],
              ['COLLECTED', 'Collected'],
              ['CANCELLED', 'Cancelled'],
              ['EXPIRED', 'Expired'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`rounded-lg px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                filter === val ? 'bg-white text-[#1F1D1A] shadow-xs' : 'text-[#5E5A54]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading pickup queue..." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="No matching reservations"
          description="Incoming reservations for this outlet will appear here live."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((order) => (
            <Card key={order.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-extrabold text-[#1F1D1A]">
                      {order.reservation_id}{' '}
                      <span className="font-normal text-[#8A847C]">({order.pickup_code})</span>
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1F1D1A]">
                      {order.user_name}{' '}
                      <span className="font-normal text-[#8A847C]">• Qty {order.quantity}</span>
                    </p>
                    <p className="text-xs text-[#5E5A54]">{order.listing_title}</p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                {order.note && (
                  <p className="mt-2.5 rounded-lg border border-[#F0ECE6] bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#5E5A54]">
                    Note: {order.note}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A847C]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#5E5A54]">
                    <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
                    Pickup {order.pickup_start}–{order.pickup_end}
                  </span>
                  <span className="font-bold text-[#1F1D1A] tabular-nums">
                    {formatINR(order.total_amount)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#8A847C]">
                  Reserved: {formatRelativeDate(order.created_at)} • Payment: {order.payment_status}
                </p>
              </div>

              {order.status === 'CONFIRMED' && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#F0ECE6] pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMode('qr')
                      setVerifyInput(order.qr_payload)
                      runVerify(true, order.qr_payload, 'qr')
                    }}
                    leftIcon={<QrCode className="h-3.5 w-3.5" />}
                  >
                    Quick Verify
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => onCollect(order, order.pickup_code)}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    Mark Collected
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onCancel(order)}
                    title="Cancel reservation"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
