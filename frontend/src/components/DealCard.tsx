import { Clock, MapPin, Star, Sparkles } from 'lucide-react'
import type { Listing } from '../types'
import { formatINR, formatTimeRemaining } from '../lib/format'
import { getFoodImageUrl } from '../lib/foodImages'
import { VegBadge } from './StatusBadge'
import { FoodImage } from './ui/FoodImage'
import { Button } from './ui/Button'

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

  return (
    <article
      onClick={() => onSelect(listing)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(listing)
        }
      }}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-200 cursor-pointer hover:border-[#D6CFC5] hover:shadow-[0_10px_24px_-14px_rgba(31,29,26,0.18)] focus:outline-none focus:ring-2 focus:ring-[#FC8019]/40 ${
        featured ? 'border-[#FCD5B5]' : 'border-[#E8E3DC]'
      }`}
    >
      {/* Food Photography */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F0EB]">
        <FoodImage
          src={imgUrl}
          alt={listing.title}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Top badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-md bg-[#1F1D1A] px-2 py-1 text-[11px] font-bold tracking-wide text-white tabular-nums">
              {listing.discount_percent}% OFF
            </span>
            {featured && (
              <span className="inline-flex items-center rounded-md bg-[#FC8019] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Featured
              </span>
            )}
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold tabular-nums ${
              urgent
                ? 'bg-[#B42318] text-white'
                : 'border border-[#E8E3DC] bg-white/95 text-[#1F1D1A]'
            }`}
          >
            <Clock className="h-3 w-3" />
            {timeLabel}
          </span>
        </div>

        {/* Bottom overlay tags */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-[#E8E3DC] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#5E5A54]">
            {listing.category}
          </span>
          {listing.is_surprise_bag && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#FCD5B5] bg-[#FFF4EA] px-2 py-0.5 text-[10px] font-semibold text-[#C25900]">
              <Sparkles className="h-3 w-3" />
              Surprise Bag
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Restaurant & rating */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-semibold text-[#5E5A54]">
            {listing.restaurant_name}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1F1D1A] tabular-nums">
            <Star className="h-3.5 w-3.5 fill-[#15803D] text-[#15803D]" />
            {listing.restaurant_rating.toFixed(1)}
          </span>
        </div>

        {/* Location line */}
        <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#8A847C]">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {listing.restaurant_zone} • {listing.restaurant_walk_minutes} min walk
          </span>
        </p>

        {/* Title & Veg indicator */}
        <div className="mt-2.5 flex items-start gap-2">
          <div className="mt-[3px]">
            <VegBadge isVeg={listing.is_veg} />
          </div>
          <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-[#1F1D1A]">
            {listing.title}
          </h3>
        </div>

        {/* Collection window pill */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF8F5] border border-[#EFECE6] px-2 py-0.5 text-[#5E5A54]">
            <Clock className="h-3 w-3 text-[#FC8019]" />
            Pickup {listing.pickup_start}–{listing.pickup_end}
          </span>
          {listing.is_available_now && !isSoldOut && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF3] px-2 py-0.5 text-[#15803D] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
              Available now
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-end justify-between border-t border-[#F0ECE6] pt-3.5 mt-4">
          <div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="font-display text-lg font-bold text-[#1F1D1A]">
                {formatINR(listing.discounted_price)}
              </span>
              <span className="text-xs font-medium text-[#8A847C] line-through">
                {formatINR(listing.original_price)}
              </span>
            </div>
            <p
              className={`text-[11px] font-semibold ${
                isSoldOut
                  ? 'text-[#8A847C]'
                  : listing.quantity_remaining <= 3
                    ? 'text-[#B42318]'
                    : 'text-[#5E5A54]'
              }`}
            >
              {isSoldOut
                ? 'Sold out'
                : `${listing.quantity_remaining} left`}
            </p>
          </div>
          <Button
            size="sm"
            variant={isSoldOut ? 'outline' : 'primary'}
            disabled={isSoldOut}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(listing)
            }}
          >
            {isSoldOut ? 'Sold Out' : 'Reserve Meal'}
          </Button>
        </div>
      </div>
    </article>
  )
}
