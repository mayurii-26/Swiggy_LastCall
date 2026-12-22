import { useCallback, useEffect, useState } from 'react'
import {
  Clock,
  CreditCard,
  Leaf,
  MapPin,
  QrCode,
  RefreshCw,
  Ticket,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import type { Order, StudentImpact, User } from '../../types'
import { api } from '../../lib/api'
import { formatINR, formatRelativeDate, formatTimeRemaining } from '../../lib/format'
import { OrderStatusBadge, VegBadge } from '../../components/StatusBadge'
import { QRPickupPassModal } from '../../components/QRPickupPassModal'
import { DemoCheckoutPanel } from '../../components/DemoCheckoutPanel'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from '../../components/ui'

interface MyReservationsPageProps {
  currentUser: User
  onNavigate: (route: string) => void
  notify: (type: 'success' | 'error', text: string) => void
  onDataChange: () => void
}

type ReservationTab = 'ACTIVE' | 'CONFIRMED' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED'

const TABS: { id: ReservationTab; label: string }[] = [
  { id: 'ACTIVE', label: 'Active' },
  { id: 'CONFIRMED', label: 'Ready for Pickup' },
  { id: 'COLLECTED', label: 'Collected' },
  { id: 'CANCELLED', label: 'Cancelled' },
  { id: 'EXPIRED', label: 'Expired' },
]

export function MyReservationsPage({
  currentUser,
  onNavigate,
  notify,
  onDataChange,
}: MyReservationsPageProps) {
  const [orders, setOrders] = useState<Order[]>([])
  const [impact, setImpact] = useState<StudentImpact | null>(null)
  const [activeTab, setActiveTab] = useState<ReservationTab>('ACTIVE')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const [qrOrder, setQrOrder] = useState<Order | null>(null)
  const [checkoutOrder, setCheckoutOrder] = useState<Order | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [oData, iData] = await Promise.all([
        api.getOrders({ user_id: currentUser.id, status: activeTab }),
        api.getStudentImpact(currentUser.id),
      ])
      setOrders(oData)
      setImpact(iData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reservations')
    } finally {
      setLoading(false)
    }
  }, [currentUser.id, activeTab])

  useEffect(() => {
    load()
  }, [load])

  async function handleCancel(orderId: number) {
    setCancellingId(orderId)
    try {
      await api.cancelOrder(orderId)
      notify('success', 'Reservation cancelled and stock restored.')
      await load()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to cancel reservation')
    } finally {
      setCancellingId(null)
    }
  }

  async function handleCancelFromCheckout(order: Order) {
    await handleCancel(order.id)
    setCheckoutOrder(null)
  }

  function handlePaidFromCheckout(confirmed: Order) {
    setCheckoutOrder(null)
    setQrOrder(confirmed)
    notify('success', `Payment confirmed! QR pass ready for ${confirmed.reservation_id}.`)
    load()
    onDataChange()
  }

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        eyebrow="Student"
        title="My Reservations"
        description="Complete pending checkouts, view your Pickup Pass, and review past orders."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={load}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button size="sm" onClick={() => onNavigate('discover')}>
              Discover Drops
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Holds & Passes"
          value={impact?.active_reservations ?? 0}
          subtext="Pending payment or ready for pickup"
          icon={<Ticket className="h-4 w-4" />}
          tone="warning"
        />
        <StatCard
          label="Money Saved"
          value={formatINR(impact?.total_saved ?? 0)}
          subtext={`Across ${impact?.meals_rescued ?? 0} rescued meals`}
          icon={<Wallet className="h-4 w-4" />}
          tone="brand"
        />
        <StatCard
          label="CO₂e Avoided"
          value={`${(impact?.co2_saved_kg ?? 0).toFixed(1)} kg`}
          subtext={`${(impact?.food_saved_kg ?? 0).toFixed(1)} kg food diverted`}
          icon={<Leaf className="h-4 w-4" />}
          tone="positive"
        />
      </div>

      {/* Required 5 Tabs */}
      <div className="no-scrollbar flex overflow-x-auto pb-1">
        <div className="inline-flex shrink-0 rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-1 text-xs font-semibold">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 whitespace-nowrap transition cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-[#1F1D1A] shadow-xs'
                  : 'text-[#5E5A54] hover:text-[#1F1D1A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <LoadingState label="Loading reservations from FastAPI..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title={`No ${TABS.find((t) => t.id === activeTab)?.label.toLowerCase()} reservations`}
          description="Reserve a surplus meal from Discover to get a simulated checkout and QR pickup pass."
          actionLabel="Explore live drops"
          onAction={() => onNavigate('discover')}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const countdown = formatTimeRemaining(order.expires_at)
            return (
              <Card key={order.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="mt-1">
                        <VegBadge isVeg={order.is_veg} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold text-[#FC8019]">
                          {order.reservation_id}
                        </p>
                        <h3 className="font-display text-base font-bold leading-snug text-[#1F1D1A]">
                          {order.listing_title}
                        </h3>
                        <p className="text-xs font-medium text-[#5E5A54]">
                          {order.restaurant_name}
                        </p>
                      </div>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#5E5A54]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#8A847C]" />
                      {order.restaurant_zone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#8A847C]" />
                      {order.pickup_start}–{order.pickup_end}
                    </span>
                    <span>Qty: {order.quantity}</span>
                  </div>

                  {/* Action Box based on status */}
                  {order.status === 'CONFIRMED' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#FC8019]/60 bg-[#FFF4EA] p-3.5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#C25900]">
                          Ready for Pickup • {countdown.label}
                        </p>
                        <p className="font-mono text-xl font-extrabold tracking-widest text-[#1F1D1A]">
                          {order.pickup_code}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => setQrOrder(order)}
                          leftIcon={<QrCode className="h-3.5 w-3.5" />}
                        >
                          Pickup Pass
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order.id)}
                          title="Cancel reservation"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {order.status === 'PENDING_PAYMENT' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                      <div>
                        <p className="text-[11px] font-bold text-[#92400E]">
                          Complete payment to unlock your Pickup Pass
                        </p>
                        <p className="text-[11px] text-[#78350F]">
                          Stock held until {order.pickup_end}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => setCheckoutOrder(order)}
                          leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                        >
                          Pay {formatINR(order.total_amount)}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order.id)}
                          title="Cancel hold"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[#F0ECE6] pt-3 text-xs">
                  <span className="text-[#8A847C]">
                    {formatRelativeDate(order.created_at)}
                    {order.payment_status === 'REFUNDED_DEMO' && (
                      <strong className="ml-1.5 text-[#5E5A54]">• Refunded (simulated)</strong>
                    )}
                    {order.status !== 'CANCELLED' && order.status !== 'EXPIRED' && (
                      <span className="ml-1.5">
                        • Saved{' '}
                        <strong className="text-[#15803D]">{formatINR(order.savings_amount)}</strong>
                      </span>
                    )}
                  </span>
                  <span className="font-display text-sm font-bold text-[#1F1D1A] tabular-nums">
                    {formatINR(order.total_amount)}
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {qrOrder && <QRPickupPassModal order={qrOrder} onClose={() => setQrOrder(null)} />}

      {checkoutOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/50 p-4"
          onClick={() => setCheckoutOrder(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E8E3DC] bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1F1D1A]">
                Checkout
              </h2>
              <button
                onClick={() => setCheckoutOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E3DC] text-[#5E5A54] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <DemoCheckoutPanel
              order={checkoutOrder}
              onPaid={handlePaidFromCheckout}
              onCancelHold={handleCancelFromCheckout}
            />
          </div>
        </div>
      )}
    </div>
  )
}
