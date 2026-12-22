import type { ListingStatus, OrderStatus } from '../types'

export function VegBadge({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white ${
        isVeg ? 'border-[#0F8A65]' : 'border-[#E84A4A]'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${isVeg ? 'bg-[#0F8A65]' : 'bg-[#E84A4A]'}`}
      />
    </span>
  )
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    PENDING_PAYMENT: 'bg-[#FFF4EA] text-[#C25900] border-[#FCD5B5]',
    CONFIRMED:       'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    COLLECTED:       'bg-[#ECFDF3] text-[#0F8A65] border-[#BDECD5]',
    CANCELLED:       'bg-[#F8F4F0] text-[#686B76] border-[#E9E2D8]',
    EXPIRED:         'bg-[#FEF3F2] text-[#B42318] border-[#F2C6C2]',
  }
  const labels: Record<OrderStatus, string> = {
    PENDING_PAYMENT: 'Awaiting Payment',
    CONFIRMED:       'Ready for Pickup',
    COLLECTED:       'Collected ✓',
    CANCELLED:       'Cancelled',
    EXPIRED:         'Expired',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
        styles[status] || styles.CANCELLED
      }`}
    >
      {labels[status] || status}
    </span>
  )
}

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  const styles: Record<ListingStatus, string> = {
    ACTIVE:   'bg-[#ECFDF3] text-[#0F8A65] border-[#BDECD5]',
    PAUSED:   'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    SOLD_OUT: 'bg-[#FEF3F2] text-[#B42318] border-[#F2C6C2]',
  }
  const labels: Record<ListingStatus, string> = {
    ACTIVE:   '● Live',
    PAUSED:   '⏸ Paused',
    SOLD_OUT: '✕ Sold Out',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${styles[status]}`}
    >
      {labels[status]}
    </span>
  )
}
