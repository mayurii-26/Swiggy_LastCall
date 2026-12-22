import { Clock, MapPin, Star, Sparkles, Flame } from 'lucide-react'
import type { Listing } from '../types'
import { formatINR, formatTimeRemaining } from '../lib/format'
import { getFoodImageUrl } from '../lib/foodImages'
import { VegBadge } from './StatusBadge'
import { FoodImage } from './ui/FoodImage'

export function DealCard({
  listing,
  onSelect,
  featured = false,
}: {
  listing: Listing
  onSelect: (listing: Listing) => void
  featured?: boolean
}) {
  const { label: timeLabel, urgent } = formatTimeRemaining(listing.expires_at)
  const isSoldOut = listing.status !== 'ACTIVE' || listing.quantity_remaining <= 0
  const imgUrl = listing.image_url || getFoodImageUrl(listing.title, listing.category)
  const lowStock = !isSoldOut && listing.quantity_remaining <= 3

  return (
    <article
      onClick={() => !isSoldOut && onSelect(listing)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          if (!isSoldOut) onSelect(listing)
        }
      }}
      className={`restaurant-card group flex flex-col text-left border focus:outline-none focus:ring-2 focus:ring-[#FC8019]/40 ${
        isSoldOut ? 'opacity-70 cursor-default' : 'cursor-pointer'
      } ${featured ? 'border-[#FCD5B5]' : 'border-[#EDE8E0]'}`}
    >
      {/* Food Photo */}
      <div className="relative card-photo w-full overflow-hidden bg-[#F3EEE9]">
        <FoodImage
          src={imgUrl}
          alt={listing.title}
          className={`h-full w-full transition-transform duration-500 ${!isSoldOut ? 'group-hover:scale-[1.06]' : ''}`}
        />

        {/* Photo overlay scrim */}
        <div className="absolute inset-0 photo-scrim pointer-events-none" />

        {/* Sold-out overlay */}
        {isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1C1C1C]/55">
            <span className="rounded-xl bg-[#1C1C1C]/90 px-4 py-2 text-sm font-extrabold uppercase tracking-widest text-white">
              Sold Out
            </span>
          </div>
        )}

        {/* Discount badge — top left */}
        <div className="absolute left-0 top-0 flex flex-col items-start gap-1 pointer-events-none">
          <div className="discount-ribbon">
            {listing.discount_percent}% OFF
          </div>
        </div>

        {/* Top right: featured / time badges */}
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1.5 pointer-events-none">
          {featured && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FC8019] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow">
              <Flame className="h-2.5 w-2.5" />
              Featured
            </span>
          )}
          {listing.is_surprise_bag && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#FCD5B5] bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#C25900]">
              <Sparkles className="h-2.5 w-2.5" />
              Surprise Bag
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums shadow-sm ${
              urgent
                ? 'bg-[#D7385E] text-white'
                : 'bg-[#1C1C1C]/85 text-white'
            }`}
          >
            {urgent && <span className="urgency-dot h-1.5 w-1.5 rounded-full bg-white" />}
            <Clock className="h-3 w-3" />
            {timeLabel}
          </span>
        </div>

        {/* Bottom overlay: offer strip */}
        {!isSoldOut && listing.discount_percent >= 30 && (
          <div className="card-offer-strip pointer-events-none">
            🎉 {listing.discount_percent}% off · Save {formatINR(listing.original_price - listing.discounted_price)}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-3.5">
        {/* Restaurant + rating */}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[12px] font-semibold text-[#686B76]">
            {listing.restaurant_name}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#48C479] px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
            <Star className="h-3 w-3 fill-white stroke-none" />
            {listing.restaurant_rating.toFixed(1)}
          </span>
        </div>

        {/* Title + veg */}
        <div className="mt-1.5 flex items-start gap-1.5">
          <div className="mt-[3px] shrink-0">
            <VegBadge isVeg={listing.is_veg} />
          </div>
          <h3 className="line-clamp-2 font-display text-[15px] font-extrabold leading-snug text-[#1C1C1C]">
            {listing.title}
          </h3>
        </div>

        {/* Meta pills row */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="delivery-pill">
            <MapPin className="h-3 w-3 text-[#FC8019]" />
            {listing.restaurant_zone} · {listing.restaurant_walk_minutes} min
          </span>
          <span className="delivery-pill">
            <Clock className="h-3 w-3 text-[#FC8019]" />
            {listing.pickup_start}–{listing.pickup_end}
          </span>
          {listing.is_available_now && !isSoldOut && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF3] px-1.5 py-0.5 text-[11px] font-bold text-[#0F8A65]">
              <span className="urgency-dot h-1.5 w-1.5 rounded-full bg-[#0F8A65]" />
              Now
            </span>
          )}
        </div>

        {/* Price + CTA footer */}
        <div className="mt-auto flex items-end justify-between border-t border-[#F0EBE4] pt-3 mt-3">
          <div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="font-display text-lg font-extrabold text-[#1C1C1C]">
                {formatINR(listing.discounted_price)}
              </span>
              <span className="text-xs font-medium text-[#93959F] line-through">
                {formatINR(listing.original_price)}
              </span>
            </div>
            <p
              className={`mt-0.5 text-[11px] font-bold ${
                isSoldOut
                  ? 'text-[#93959F]'
                  : lowStock
                    ? 'text-[#D7385E]'
                    : 'text-[#0F8A65]'
              }`}
            >
              {isSoldOut
                ? 'Sold out'
                : lowStock
                  ? `Only ${listing.quantity_remaining} left!`
                  : `${listing.quantity_remaining} portions available`}
            </p>
          </div>

          {!isSoldOut ? (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onSelect(listing)
              }}
              className="btn-add"
            >
              Reserve
            </button>
          ) : (
            <span className="rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-4 py-1.5 text-[12px] font-bold text-[#93959F]">
              Sold Out
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
