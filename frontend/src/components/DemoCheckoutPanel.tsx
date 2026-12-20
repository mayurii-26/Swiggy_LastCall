import { useState } from 'react'
import {
  AlertCircle,
  Clock,
  CreditCard,
  ShieldAlert,
  Smartphone,
  Wallet,
  Store,
} from 'lucide-react'
import type { Order, PaymentMethod } from '../types'
import { api } from '../lib/api'
import { formatINR } from '../lib/format'
import { Button } from './ui'

const METHODS: { id: PaymentMethod; label: string; desc: string; icon: typeof Smartphone }[] = [
  { id: 'DEMO_UPI', label: 'UPI', desc: 'Instant UPI approval (simulated)', icon: Smartphone },
  { id: 'DEMO_CARD', label: 'Card', desc: 'Debit or credit card (simulated)', icon: CreditCard },
  { id: 'DEMO_WALLET', label: 'Campus Wallet', desc: 'Swiggy Money balance (simulated)', icon: Wallet },
]

export function DemoCheckoutPanel({
  order,
  onPaid,
  onCancelHold,
}: {
  order: Order
  onPaid: (confirmed: Order) => void
  onCancelHold: (order: Order) => Promise<void>
}) {
  const [method, setMethod] = useState<PaymentMethod>('DEMO_UPI')
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [paying, setPaying] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState('')

  const originalTotal = order.original_unit_price * order.quantity

  async function handlePay() {
    setError('')
    setPaying(true)
    try {
      const confirmed = await api.payOrder(order.id, {
        payment_method: method,
        simulate_failure: simulateFailure,
      })
      onPaid(confirmed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed. Please retry.')
    } finally {
      setPaying(false)
    }
  }

  async function handleCancel() {
    setCancelling(true)
    try {
      await onCancelHold(order)
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Clear simulated payment disclosure */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#78350F]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
        <p>
          <strong className="text-[#92400E]">Simulated payment:</strong> No real payment gateway is connected and no money is charged. Completing checkout confirms your reservation and issues your Pickup Pass.
        </p>
      </div>

      {/* Order Summary Card */}
      <div className="rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold text-[#FC8019]">
              {order.reservation_id} • HOLD ACTIVE
            </p>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#1F1D1A]">
              {order.listing_title}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5E5A54]">
              <Store className="h-3.5 w-3.5" />
              {order.restaurant_name} • Qty: {order.quantity}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-white border border-[#E8E3DC] px-3 py-2 text-xs font-semibold text-[#1F1D1A]">
          <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
          Pickup Window: {order.pickup_start} – {order.pickup_end}
        </div>

        <div className="space-y-1.5 border-t border-[#E8E3DC] pt-3 text-sm tabular-nums">
          <div className="flex justify-between text-[#5E5A54]">
            <span>Original amount ({order.quantity}×)</span>
            <span className="line-through">{formatINR(originalTotal)}</span>
          </div>
          <div className="flex justify-between font-semibold text-[#15803D]">
            <span>LastCall discount</span>
            <span>−{formatINR(order.savings_amount)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E8E3DC] pt-2 font-display text-base font-extrabold text-[#1F1D1A]">
            <span>Total Payable</span>
            <span>{formatINR(order.total_amount)}</span>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.06em] text-[#8A847C]">
          Choose Simulated Method
        </p>
        <div className="grid gap-2">
          {METHODS.map((m) => {
            const Icon = m.icon
            const selected = method === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                  selected
                    ? 'border-[#FC8019] bg-[#FFF4EA]'
                    : 'border-[#E8E3DC] bg-white hover:bg-[#FAF8F5]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      selected ? 'bg-[#FC8019] text-white' : 'bg-[#F3F0EB] text-[#5E5A54]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1F1D1A]">{m.label}</p>
                    <p className="text-[11px] text-[#5E5A54]">{m.desc}</p>
                  </div>
                </div>
                <span
                  className={`h-4 w-4 rounded-full border-2 ${
                    selected ? 'border-[#FC8019] bg-[#FC8019] shadow-[inset_0_0_0_2px_#fff]' : 'border-[#D6CFC5]'
                  }`}
                />
              </button>
            )
          })}
        </div>

        {/* Optional declined-payment simulation */}
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5E5A54]">
          <input
            type="checkbox"
            checked={simulateFailure}
            onChange={(e) => setSimulateFailure(e.target.checked)}
            className="accent-[#B42318]"
          />
          Simulate declined payment
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[#F2C6C2] bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          size="lg"
          disabled={cancelling || paying}
          onClick={handleCancel}
          className="sm:w-44"
        >
          {cancelling ? 'Releasing...' : 'Cancel Hold'}
        </Button>
        <Button
          size="lg"
          disabled={paying || cancelling}
          onClick={handlePay}
          className="flex-1"
        >
          {paying ? 'Confirming Reservation...' : `Pay ${formatINR(order.total_amount)}`}
        </Button>
      </div>
      <p className="text-center text-[11px] text-[#8A847C]">
        Simulated payment only — no actual charge occurs.
      </p>
    </div>
  )
}
