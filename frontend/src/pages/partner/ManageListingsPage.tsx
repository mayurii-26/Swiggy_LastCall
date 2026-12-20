import { Plus, Pencil, Pause, Play, Trash2, ClipboardList, Store } from 'lucide-react'
import type { Listing, Restaurant, User } from '../../types'
import { formatINR } from '../../lib/format'
import { getFoodImageUrl } from '../../lib/foodImages'
import { ListingStatusBadge, VegBadge } from '../../components/StatusBadge'
import { Button, Card, EmptyState, ErrorState, FoodImage, LoadingState, PageHeader } from '../../components/ui'

interface ManageListingsProps {
  currentUser: User
  restaurants: Restaurant[]
  selectedRestaurant: Restaurant | null
  onSelectRestaurantId: (id: number) => void
  listings: Listing[]
  loading: boolean
  error: string | null
  onRetry: () => void
  onOpenCreate: () => void
  onEdit: (listing: Listing) => void
  onToggleStatus: (listing: Listing) => void
  onAdjustStock: (listing: Listing, delta: number) => void
  onDelete: (listing: Listing) => void
}

export function ManageListingsPage({
  currentUser,
  restaurants,
  selectedRestaurant,
  onSelectRestaurantId,
  listings,
  loading,
  error,
  onRetry,
  onOpenCreate,
  onEdit,
  onToggleStatus,
  onAdjustStock,
  onDelete,
}: ManageListingsProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FCD5B5] bg-[#FFF4EA] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[#1F1D1A]">
          <Store className="h-4 w-4 text-[#FC8019]" />
          <span>
            <strong>{currentUser.name}</strong> • Updates sync immediately to Available Meals
          </span>
        </div>
        <span className="rounded-full bg-white border border-[#FCD5B5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C25900]">
          Live SQLite Sync
        </span>
      </div>

      <PageHeader
        eyebrow="Kitchen Inventory"
        title="Manage Listings"
        description="Create, edit, pause/resume, update remaining stock, or safely deactivate surplus meal listings."
        actions={
          <>
            <select
              value={selectedRestaurant?.id ?? ''}
              onChange={(e) => onSelectRestaurantId(Number(e.target.value))}
              className="h-9.5 rounded-xl border border-[#E8E3DC] bg-white px-3 text-xs font-semibold text-[#1F1D1A] outline-none focus:border-[#FC8019]"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <Button size="sm" onClick={onOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>
              Create Listing
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <LoadingState label="Loading outlet listings..." />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No listings created yet"
          description="Post your first LastCall meal listing to start recovering revenue on unsold inventory."
          actionLabel="Create listing"
          onAction={onOpenCreate}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E8E3DC] bg-[#FAF8F5] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                <tr>
                  <th className="px-5 py-3.5">Meal & Info</th>
                  <th className="px-4 py-3.5">Pricing</th>
                  <th className="px-4 py-3.5">Collection Window</th>
                  <th className="px-4 py-3.5">Available Qty</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE6]">
                {listings.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FoodImage
                          src={item.image_url || getFoodImageUrl(item.title, item.category)}
                          alt={item.title}
                          className="h-12 w-16 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <VegBadge isVeg={item.is_veg} />
                            <p className="truncate font-semibold text-[#1F1D1A]">{item.title}</p>
                          </div>
                          <p className="text-xs text-[#8A847C]">
                            {item.category}
                            {item.is_featured ? ' • Featured' : ''}
                            {item.is_surprise_bag ? ' • Surprise Bag' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                      <div className="font-bold text-[#1F1D1A]">
                        {formatINR(item.discounted_price)}{' '}
                        <span className="text-xs font-normal text-[#8A847C] line-through">
                          {formatINR(item.original_price)}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#15803D]">
                        {item.discount_percent}% off
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#5E5A54] whitespace-nowrap">
                      {item.pickup_start} – {item.pickup_end}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="inline-flex items-center rounded-lg border border-[#E8E3DC] bg-white">
                        <button
                          onClick={() => onAdjustStock(item, -1)}
                          className="px-2 py-1 text-xs font-bold text-[#5E5A54] hover:bg-[#FAF8F5] cursor-pointer"
                          title="Decrease stock"
                        >
                          −
                        </button>
                        <span className="min-w-[46px] text-center text-xs font-bold text-[#1F1D1A] tabular-nums">
                          {item.quantity_remaining}/{item.quantity_total}
                        </span>
                        <button
                          onClick={() => onAdjustStock(item, 1)}
                          className="px-2 py-1 text-xs font-bold text-[#5E5A54] hover:bg-[#FAF8F5] cursor-pointer"
                          title="Increase stock"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <ListingStatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(item)}
                          title="Edit listing"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={item.status === 'SOLD_OUT'}
                          onClick={() => onToggleStatus(item)}
                          title={item.status === 'ACTIVE' ? 'Pause listing' : 'Resume listing'}
                        >
                          {item.status === 'ACTIVE' ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onDelete(item)}
                          title="Delete or deactivate listing"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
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
