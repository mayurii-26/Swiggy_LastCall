import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChefHat,
  Clock,
  Info,
  Leaf,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Star,
  Store,
  X,
  ArrowRight,
} from 'lucide-react'
import type { Listing, Order } from '../types'
import { api } from '../lib/api'
import { cleanDisplayLabel, formatINR, formatTimeRemaining } from '../lib/format'
import { getFoodImageUrl } from '../lib/foodImages'
import { VegBadge } from './StatusBadge'
import { DemoCheckoutPanel } from './DemoCheckoutPanel'
import { QRPickupPassCard } from './QRPickupPassModal'
import { Button, ErrorState, FoodImage, LoadingState } from './ui'

interface MealDetailModalProps {
  listingId: number
  userId: number
  onClose: () => void
  onOrderUpdated: () => void
  notify: (type: 'success' | 'error', text: string) => void
}

type ModalStep = 'detail' | 'checkout' | 'pass'

export function MealDetailModal({
  listingId,
  userId,
  onClose,
  onOrderUpdated,
  notify,
}: MealDetailModalProps) {
  const [step, setStep] = useState<ModalStep>('detail')
  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [heldOrder, setHeldOrder] = useState<Order | null>(null)
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null)

  // Stable idempotency key per modal session/attempt prevents duplicate reservations on double-click
  const idempotencyKeyRef = useRef<string>(
    `idem-${userId}-${listingId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  )

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const data = await api.getListing(listingId)
      setListing(data)
      setQuantity((q) => Math.max(1, Math.min(q, Math.max(1, data.quantity_remaining))))
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to fetch meal details')
    } finally {
      setLoading(false)
    }
  }, [listingId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleProceedToCheckout() {
    if (!listing || submitting) return
    if (quantity < 1 || quantity > listing.quantity_remaining) {
      setSubmitError(`Only ${listing.quantity_remaining} portion(s) currently available.`)
      return
    }
    setSubmitError('')
    setSubmitting(true)
    try {
      const order = await api.createOrder({
        user_id: userId,
        listing_id: listing.id,
        quantity,
        note,
        idempotency_key: idempotencyKeyRef.current,
      })
      setHeldOrder(order)
      onOrderUpdated()
      if (order.status === 'CONFIRMED') {
        setConfirmedOrder(order)
        setStep('pass')
      } else {
        setStep('checkout')
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not reserve meal')
      loadDetail()
    } finally {
      setSubmitting(false)
    }
  }

  function handlePaymentConfirmed(order: Order) {
    setConfirmedOrder(order)
    setStep('pass')
    notify('success', `Confirmed! Reservation ${order.reservation_id} is ready for pickup.`)
    onOrderUpdated()
  }

  async function handleCancelHold(order: Order) {
    try {
      await api.cancelOrder(order.id)
      notify('success', 'Reservation hold cancelled and inventory released.')
      onOrderUpdated()
      onClose()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to cancel reservation hold')
    }
  }

  const ingredientList = listing?.ingredients
    ? listing.ingredients.split(',').map((s) => s.trim()).filter(Boolean)
    : []

  const isExpired = listing
    ? new Date(listing.expires_at.endsWith('Z') ? listing.expires_at : `${listing.expires_at}Z`).getTime() <= Date.now()
    : false
  const isUnavailable = !listing || listing.status !== 'ACTIVE' || listing.quantity_remaining <= 0 || isExpired
  const countdown = listing ? formatTimeRemaining(listing.expires_at) : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/50 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E8E3DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header with Stepper */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E8E3DC] bg-white/95 px-5 py-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {(
              [
                ['detail', '1. Meal'],
                ['checkout', '2. Checkout'],
                ['pass', '3. QR Pass'],
              ] as const
            ).map(([s, label], idx) => {
              const active = step === s
              const done =
                (s === 'detail' && (step === 'checkout' || step === 'pass')) ||
                (s === 'checkout' && step === 'pass')
              return (
                <div key={s} className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 transition ${
                      active
                        ? 'bg-[#FC8019] text-white'
                        : done
                          ? 'bg-[#ECFDF3] text-[#15803D]'
                          : 'bg-[#F3F0EB] text-[#8A847C]'
                    }`}
                  >
                    {label}
                  </span>
                  {idx < 2 && <span className="text-[#D6CFC5]">/</span>}
                </div>
              )
            })}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E3DC] text-[#5E5A54] transition hover:bg-[#FAF8F5] hover:text-[#1F1D1A] cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'pass' && confirmedOrder ? (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="text-center">
              <h2 className="font-display text-xl font-bold text-[#1F1D1A]">
                Your LastCall Pickup Pass is Ready
              </h2>
              <p className="mt-0.5 text-xs text-[#5E5A54]">
                You can reopen this QR pass anytime under <strong>My Reservations</strong>.
              </p>
            </div>
            <QRPickupPassCard order={confirmedOrder} />
            <Button size="lg" className="w-full" onClick={onClose}>
              Done — Back to Marketplace
            </Button>
          </div>
        ) : step === 'checkout' && heldOrder ? (
          <div className="p-5 sm:p-7">
            <h2 className="mb-1 font-display text-xl font-bold text-[#1F1D1A]">
              Checkout
            </h2>
            <p className="mb-5 text-xs text-[#5E5A54]">
              Your meal hold is confirmed. Complete payment below to receive your Pickup Pass.
            </p>
            <DemoCheckoutPanel
              order={heldOrder}
              onPaid={handlePaymentConfirmed}
              onCancelHold={handleCancelHold}
            />
          </div>
        ) : loading ? (
          <div className="p-8">
            <LoadingState label="Fetching live meal details..." />
          </div>
        ) : fetchError || !listing ? (
          <div className="p-8">
            <ErrorState
              title="Could not load meal details"
              message={fetchError || 'This listing is no longer available.'}
              onRetry={loadDetail}
            />
          </div>
        ) : (
          <div>
            {/* Hero Image */}
            <div className="relative h-52 w-full bg-[#F3F0EB] sm:h-60">
              <FoodImage
                src={listing.image_url || getFoodImageUrl(listing.title, listing.category)}
                alt={listing.title}
                className="h-full w-full"
              />
              <div className="absolute bottom-3 left-4 flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#1F1D1A] px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                  {listing.discount_percent}% OFF
                </span>
                <span className="rounded-md border border-[#E8E3DC] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1F1D1A]">
                  {listing.category}
                </span>
                {listing.is_surprise_bag && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#FCD5B5] bg-[#FFF4EA] px-2.5 py-1 text-xs font-semibold text-[#C25900]">
                    <Sparkles className="h-3 w-3" />
                    Surprise Bag
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-start gap-2.5">
                <div className="mt-1">
                  <VegBadge isVeg={listing.is_veg} />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold leading-snug text-[#1F1D1A]">
                    {listing.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#5E5A54]">
                    {listing.description}
                  </p>
                </div>
              </div>

              {/* Price Summary */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                    Original
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold text-[#8A847C] line-through tabular-nums">
                    {formatINR(listing.original_price)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#FC8019]">
                    LastCall Price
                  </p>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-[#1F1D1A] tabular-nums">
                    {formatINR(listing.discounted_price)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#15803D]">
                    You Save
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold text-[#15803D] tabular-nums">
                    {formatINR(listing.savings_amount)} ({listing.discount_percent}%)
                  </p>
                </div>
              </div>

              {/* Collection Window */}
              <div
                className={`flex items-start gap-3 rounded-2xl border p-3.5 ${
                  countdown?.urgent
                    ? 'border-[#F2C6C2] bg-[#FEF3F2]'
                    : 'border-[#FCD5B5] bg-[#FFF4EA]'
                }`}
              >
                <Clock
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    countdown?.urgent ? 'text-[#B42318]' : 'text-[#FC8019]'
                  }`}
                />
                <div className="flex-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1F1D1A]">
                      Collection Window: {listing.pickup_start} – {listing.pickup_end}
                    </span>
                    {countdown && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          countdown.urgent
                            ? 'bg-[#B42318] text-white'
                            : 'border border-[#FCD5B5] bg-white text-[#C25900]'
                        }`}
                      >
                        {countdown.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[#5E5A54]">
                    Available <strong>only during its stated collection window</strong>. Unclaimed passes expire automatically after the deadline.
                  </p>
                </div>
              </div>

              {/* Restaurant Card */}
              <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#E8E3DC] bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F0EB] text-[#5E5A54]">
                    <Store className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-bold text-[#1F1D1A]">
                        {listing.restaurant_name}
                      </p>
                    </div>
                    <p className="text-xs text-[#5E5A54]">{listing.restaurant_cuisine}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#8A847C]">
                      <MapPin className="h-3.5 w-3.5" />
                      {cleanDisplayLabel(listing.restaurant_address)} • {listing.restaurant_walk_minutes} min walk
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#ECFDF3] px-2 py-1 text-xs font-bold text-[#15803D] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#15803D] text-[#15803D]" />
                  {listing.restaurant_rating.toFixed(1)}
                </span>
              </div>

              {/* Ingredients & Allergens */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#5E5A54]">
                    <Info className="h-3.5 w-3.5 text-[#FC8019]" />
                    Ingredients
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ingredientList.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-lg border border-[#E8E3DC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1F1D1A]"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                    <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#B45309]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Allergens
                    </p>
                    <p className="text-xs font-medium text-[#78350F]">
                      {listing.allergens || 'Confirm directly with counter staff.'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-3.5">
                    <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#5E5A54]">
                      <ChefHat className="h-3.5 w-3.5 text-[#FC8019]" />
                      Preparation
                    </p>
                    <p className="text-xs text-[#5E5A54]">{listing.preparation_info}</p>
                  </div>
                </div>
              </div>

              {/* Quantity & Proceed */}
              <div className="space-y-3.5 rounded-2xl border border-[#E8E3DC] bg-white p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#1F1D1A]">Reservation Quantity</p>
                    <p className="text-xs text-[#5E5A54]">
                      <strong className={listing.quantity_remaining <= 3 ? 'text-[#B42318]' : 'text-[#1F1D1A]'}>
                        {listing.quantity_remaining} left
                      </strong>{' '}
                      of {listing.quantity_total}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || isUnavailable}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-[#1F1D1A] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-7 text-center font-display text-lg font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => Math.min(listing.quantity_remaining, q + 1))}
                      disabled={quantity >= listing.quantity_remaining || isUnavailable}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-[#1F1D1A] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={140}
                  placeholder="Optional pickup note (e.g., No cutlery, reaching in 10 mins)"
                  className="h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3.5 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE6] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                    <Leaf className="h-3.5 w-3.5" />
                    Avoids {(listing.co2_saved_per_pack_kg * quantity).toFixed(2)} kg CO₂e
                  </span>
                  <span className="font-display text-base font-extrabold text-[#1F1D1A] tabular-nums">
                    {formatINR(listing.discounted_price * quantity)}
                  </span>
                </div>

                {submitError && (
                  <p className="rounded-xl border border-[#F2C6C2] bg-[#FEF3F2] px-3 py-2 text-xs font-semibold text-[#B42318]">
                    {submitError}
                  </p>
                )}

                <Button
                  size="lg"
                  className="w-full"
                  disabled={submitting || isUnavailable}
                  onClick={handleProceedToCheckout}
                  rightIcon={!isUnavailable && <ArrowRight className="h-4 w-4" />}
                >
                  {isUnavailable
                    ? isExpired
                      ? 'Collection Window Expired'
                      : 'Sold Out'
                    : submitting
                      ? 'Reserving...'
                      : 'Reserve Meal'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
