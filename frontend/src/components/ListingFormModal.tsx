import { useState } from 'react'
import { X, Sparkles, Image as ImageIcon } from 'lucide-react'
import type { CreateListingPayload, Listing, UpdateListingPayload } from '../types'
import { CATEGORIES, formatINR } from '../lib/format'
import { CATEGORY_IMAGES } from '../lib/foodImages'
import { Button, FoodImage } from './ui'

export interface ListingPrefill {
  title?: string
  category?: string
  original_price?: number
  discounted_price?: number
  quantity_total?: number
  quantity_remaining?: number
  expires_in_minutes?: number
}

interface ListingFormModalProps {
  restaurantId: number
  restaurantName: string
  initialListing?: Listing | null
  prefill?: ListingPrefill | null
  onClose: () => void
  onCreate: (payload: CreateListingPayload) => Promise<void>
  onUpdate: (id: number, payload: UpdateListingPayload) => Promise<void>
}

export function ListingFormModal({
  restaurantId,
  restaurantName,
  initialListing,
  prefill,
  onClose,
  onCreate,
  onUpdate,
}: ListingFormModalProps) {
  const isEdit = Boolean(initialListing)

  const [title, setTitle] = useState(initialListing?.title ?? prefill?.title ?? '')
  const [description, setDescription] = useState(initialListing?.description ?? '')
  const [category, setCategory] = useState(
    initialListing?.category ?? prefill?.category ?? 'Bowls & Meals',
  )
  const [imageUrl, setImageUrl] = useState(
    initialListing?.image_url ?? CATEGORY_IMAGES[prefill?.category ?? 'Bowls & Meals'],
  )
  const [isVeg, setIsVeg] = useState(initialListing?.is_veg ?? true)
  const [isSurpriseBag, setIsSurpriseBag] = useState(initialListing?.is_surprise_bag ?? false)
  const [isFeatured, setIsFeatured] = useState(initialListing?.is_featured ?? false)
  const [isAvailableNow, setIsAvailableNow] = useState(initialListing?.is_available_now ?? true)
  const [isOtherwiseUnsoldSurplus, setIsOtherwiseUnsoldSurplus] = useState(
    initialListing?.is_otherwise_unsold_surplus ?? true,
  )
  const [originalPrice, setOriginalPrice] = useState(
    String(prefill?.original_price ?? initialListing?.original_price ?? 220),
  )
  const [discountedPrice, setDiscountedPrice] = useState(
    String(prefill?.discounted_price ?? initialListing?.discounted_price ?? 89),
  )
  const [quantityTotal, setQuantityTotal] = useState(
    String(prefill?.quantity_total ?? initialListing?.quantity_total ?? 8),
  )
  const [quantityRemaining, setQuantityRemaining] = useState(
    String(prefill?.quantity_remaining ?? initialListing?.quantity_remaining ?? 8),
  )
  const [weightKg, setWeightKg] = useState(String(initialListing?.weight_kg ?? 0.5))
  const [pickupStart, setPickupStart] = useState(initialListing?.pickup_start ?? '21:30')
  const [pickupEnd, setPickupEnd] = useState(initialListing?.pickup_end ?? '23:30')
  const [expiresInMinutes, setExpiresInMinutes] = useState(
    String(prefill?.expires_in_minutes ?? 120),
  )
  const [ingredients, setIngredients] = useState(initialListing?.ingredients ?? '')
  const [allergens, setAllergens] = useState(initialListing?.allergens ?? '')
  const [preparationInfo, setPreparationInfo] = useState(initialListing?.preparation_info ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const orig = Number(originalPrice) || 0
  const disc = Number(discountedPrice) || 0
  const discountPct = orig > 0 && disc > 0 && disc < orig ? Math.round((1 - disc / orig) * 100) : 0
  const savings = orig > disc && disc > 0 ? orig - disc : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (title.trim().length < 3) {
      setError('Meal name must be at least 3 characters.')
      return
    }
    if (orig <= 0 || disc <= 0 || disc >= orig) {
      setError('Discounted price must be greater than ₹0 and strictly less than original price.')
      return
    }
    if (pickupStart === pickupEnd) {
      setError('Collection end time must differ from start time.')
      return
    }
    const qtyTotal = Number(quantityTotal)
    const qtyRem = Number(quantityRemaining)
    if (!Number.isFinite(qtyTotal) || qtyTotal < 1) {
      setError('Total portions must be at least 1.')
      return
    }
    if (isEdit && (!Number.isFinite(qtyRem) || qtyRem < 0)) {
      setError('Remaining quantity cannot be negative.')
      return
    }

    setSaving(true)
    try {
      if (isEdit && initialListing) {
        await onUpdate(initialListing.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          image_url: imageUrl.trim(),
          is_veg: isVeg,
          is_surprise_bag: isSurpriseBag,
          is_featured: isFeatured,
          is_available_now: isAvailableNow,
          is_otherwise_unsold_surplus: isOtherwiseUnsoldSurplus,
          original_price: orig,
          discounted_price: disc,
          quantity_total: Math.max(qtyTotal, qtyRem),
          quantity_remaining: Math.max(0, qtyRem),
          weight_kg: Math.max(0.1, Number(weightKg) || 0.45),
          pickup_start: pickupStart,
          pickup_end: pickupEnd,
          ingredients: ingredients.trim(),
          allergens: allergens.trim(),
          preparation_info: preparationInfo.trim(),
        })
      } else {
        await onCreate({
          restaurant_id: restaurantId,
          title: title.trim(),
          description: description.trim() || 'Fresh evening batch ready for campus pickup.',
          category,
          image_url: imageUrl.trim() || CATEGORY_IMAGES[category] || '',
          is_veg: isVeg,
          is_surprise_bag: isSurpriseBag,
          is_featured: isFeatured,
          is_available_now: isAvailableNow,
          is_otherwise_unsold_surplus: isOtherwiseUnsoldSurplus,
          original_price: orig,
          discounted_price: disc,
          quantity_total: Math.max(1, qtyTotal),
          weight_kg: Math.max(0.1, Number(weightKg) || 0.45),
          pickup_start: pickupStart,
          pickup_end: pickupEnd,
          expires_in_minutes: Math.max(15, Number(expiresInMinutes) || 120),
          ingredients: ingredients.trim(),
          allergens: allergens.trim(),
          preparation_info:
            preparationInfo.trim() || 'Prepared fresh today in small batches for closing-hour pickup.',
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1A]/50 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E8E3DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E8E3DC] bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FC8019]">
              {restaurantName}
            </p>
            <h3 className="font-display text-lg font-bold text-[#1F1D1A]">
              {isEdit ? 'Edit Surplus Listing' : 'Create Surplus Meal Listing'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E3DC] text-[#5E5A54] hover:bg-[#FAF8F5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Meal Name & Category */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#1F1D1A]">Meal Name *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Closing Veg Pulao + Raita Combo"
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3.5 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">Category *</label>
              <select
                value={category}
                onChange={(e) => {
                  const next = e.target.value
                  setCategory(next)
                  if (!isEdit && (!imageUrl || Object.values(CATEGORY_IMAGES).includes(imageUrl))) {
                    setImageUrl(CATEGORY_IMAGES[next] || '')
                  }
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-sm outline-none focus:border-[#FC8019]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold text-[#1F1D1A]">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what students get inside this surplus meal or box..."
              className="mt-1 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
            />
          </div>

          {/* Image URL + Live Preview */}
          <div className="grid gap-3 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-9">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1F1D1A]">
                <ImageIcon className="h-3.5 w-3.5 text-[#FC8019]" />
                Meal Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3.5 text-xs outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-3">
              <FoodImage
                src={imageUrl || CATEGORY_IMAGES[category]}
                alt="Preview"
                className="h-16 w-full rounded-xl border border-[#E8E3DC]"
              />
            </div>
          </div>

          {/* Pricing with Live Discount Calculation */}
          <div className="rounded-2xl border border-[#E8E3DC] bg-[#FAF8F5] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#5E5A54]">
                Pricing & Auto Discount
              </span>
              {discountPct > 0 ? (
                <span className="rounded-full bg-[#ECFDF3] border border-[#BBF7D0] px-2.5 py-0.5 text-xs font-bold text-[#15803D] tabular-nums">
                  {discountPct}% OFF • Students save {formatINR(savings)}
                </span>
              ) : (
                <span className="text-xs font-semibold text-[#B42318]">
                  Discounted price must be lower than original
                </span>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Original Price (₹) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-sm font-bold outline-none focus:border-[#FC8019]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">LastCall Price (₹) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={discountedPrice}
                  onChange={(e) => setDiscountedPrice(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-sm font-bold outline-none focus:border-[#FC8019]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5E5A54]">Weight / Pack (kg)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="10"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-sm outline-none focus:border-[#FC8019]"
                />
              </div>
            </div>
          </div>

          {/* Quantities & Collection Window */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">
                {isEdit ? 'Total Portions *' : 'Available Qty *'}
              </label>
              <input
                type="number"
                min="1"
                max="500"
                required
                value={quantityTotal}
                onChange={(e) => setQuantityTotal(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>

            {isEdit ? (
              <div>
                <label className="text-xs font-semibold text-[#1F1D1A]">Remaining Qty *</label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  required
                  value={quantityRemaining}
                  onChange={(e) => setQuantityRemaining(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
                />
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold text-[#1F1D1A]">Expires In</label>
                <select
                  value={expiresInMinutes}
                  onChange={(e) => setExpiresInMinutes(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-white px-3 text-sm outline-none focus:border-[#FC8019]"
                >
                  <option value="45">45 mins (Flash)</option>
                  <option value="90">90 mins</option>
                  <option value="120">2 hours</option>
                  <option value="180">3 hours</option>
                  <option value="240">4 hours</option>
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">Pickup Start *</label>
              <input
                type="time"
                required
                value={pickupStart}
                onChange={(e) => setPickupStart(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">Pickup End *</label>
              <input
                type="time"
                required
                value={pickupEnd}
                onChange={(e) => setPickupEnd(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-sm outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
          </div>

          {/* Ingredients, Allergens, Preparation Details */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">
                Ingredients (comma-separated)
              </label>
              <input
                type="text"
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                placeholder="e.g., Basmati rice, paneer, cashew gravy, naan"
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1F1D1A]">Allergen Information</label>
              <input
                type="text"
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                placeholder="e.g., Dairy, Gluten, Tree Nuts"
                className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs outline-none focus:border-[#FC8019] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#1F1D1A]">Preparation Details</label>
            <input
              type="text"
              value={preparationInfo}
              onChange={(e) => setPreparationInfo(e.target.value)}
              placeholder="e.g., Cooked fresh at 20:00 today • Stored in thermal food warmers"
              className="mt-1 h-10 w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs outline-none focus:border-[#FC8019] focus:bg-white"
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8E3DC] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A]">
              <input
                type="checkbox"
                checked={isVeg}
                onChange={(e) => setIsVeg(e.target.checked)}
                className="accent-[#15803D]"
              />
              Vegetarian
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8E3DC] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A]">
              <input
                type="checkbox"
                checked={isAvailableNow}
                onChange={(e) => setIsAvailableNow(e.target.checked)}
                className="accent-[#15803D]"
              />
              Available Now
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8E3DC] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A]">
              <input
                type="checkbox"
                checked={isSurpriseBag}
                onChange={(e) => setIsSurpriseBag(e.target.checked)}
                className="accent-[#FC8019]"
              />
              <Sparkles className="h-3.5 w-3.5 text-[#FC8019]" />
              Surprise Bag
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8E3DC] bg-white px-3 py-2 text-xs font-semibold text-[#1F1D1A]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#FC8019]"
              />
              Featured Deal
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-3 py-2 text-xs font-semibold text-[#15803D]">
              <input
                type="checkbox"
                checked={isOtherwiseUnsoldSurplus}
                onChange={(e) => setIsOtherwiseUnsoldSurplus(e.target.checked)}
                className="accent-[#15803D]"
              />
              Otherwise-unsold surplus
            </label>
          </div>

          {error && (
            <p className="rounded-xl border border-[#F2C6C2] bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 border-t border-[#E8E3DC] pt-4">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Surplus Listing'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
