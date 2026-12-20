import { useCallback, useEffect, useState } from 'react'
import type {
  CreateListingPayload,
  IntelligenceRecommendation,
  Listing,
  Order,
  PartnerAnalytics,
  Restaurant,
  UpdateListingPayload,
  User,
} from '../../types'
import { api } from '../../lib/api'
import { ListingFormModal, type ListingPrefill } from '../../components/ListingFormModal'
import { PartnerOverviewPage } from './PartnerOverviewPage'
import { ManageListingsPage } from './ManageListingsPage'
import { PartnerReservationsPage } from './PartnerReservationsPage'
import { LastCallIntelligencePage } from './LastCallIntelligencePage'

interface PartnerWorkspaceProps {
  currentUser: User
  activeRoute: string
  onNavigate: (route: string) => void
  notify: (type: 'success' | 'error', text: string) => void
  onDataChange: () => void
}

export function PartnerWorkspace({
  currentUser,
  activeRoute,
  onNavigate,
  notify,
  onDataChange,
}: PartnerWorkspaceProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number | null>(
    currentUser.restaurant_id,
  )
  const [listings, setListings] = useState<Listing[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [analytics, setAnalytics] = useState<PartnerAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingListing, setEditingListing] = useState<Listing | null>(null)
  const [modalPrefill, setModalPrefill] = useState<ListingPrefill | null>(null)

  useEffect(() => {
    if (currentUser.restaurant_id) {
      setSelectedRestaurantId(currentUser.restaurant_id)
    }
  }, [currentUser.id, currentUser.restaurant_id])

  useEffect(() => {
    api
      .getRestaurants()
      .then((list) => {
        setRestaurants(list)
        setSelectedRestaurantId((prev) => prev ?? (currentUser.restaurant_id || list[0]?.id || null))
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load outlets'))
  }, [currentUser.restaurant_id])

  const loadData = useCallback(async () => {
    if (!selectedRestaurantId) return
    setLoading(true)
    setError(null)
    try {
      const [lData, oData, aData] = await Promise.all([
        api.getListings({ restaurant_id: selectedRestaurantId, sort: 'newest' }),
        api.getOrders({ restaurant_id: selectedRestaurantId }),
        api.getPartnerAnalytics(selectedRestaurantId),
      ])
      setListings(lData)
      setOrders(oData)
      setAnalytics(aData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load partner data')
    } finally {
      setLoading(false)
    }
  }, [selectedRestaurantId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const selectedRestaurant = restaurants.find((r) => r.id === selectedRestaurantId) || null

  function openCreateModal() {
    setEditingListing(null)
    setModalPrefill(null)
    setModalOpen(true)
  }

  function openEditModal(listing: Listing) {
    setEditingListing(listing)
    setModalPrefill(null)
    setModalOpen(true)
  }

  function handleApplyToExisting(listing: Listing, rec: IntelligenceRecommendation) {
    setEditingListing(listing)
    setModalPrefill({
      discounted_price: rec.recommended_discounted_price,
      quantity_remaining: Math.min(rec.recommended_listing_quantity, listing.quantity_remaining),
    })
    setModalOpen(true)
    notify(
      'success',
      `Applied ${rec.recommended_discount_percent}% off & ${rec.recommended_listing_quantity} qty to edit form.`,
    )
  }

  function handleApplyToNew(rec: IntelligenceRecommendation) {
    setEditingListing(null)
    setModalPrefill({
      title: rec.title,
      category: rec.category,
      original_price: rec.original_price,
      discounted_price: rec.recommended_discounted_price,
      quantity_total: rec.recommended_listing_quantity,
      expires_in_minutes: Math.max(15, Math.min(240, rec.minutes_until_deadline)),
    })
    setModalOpen(true)
    notify(
      'success',
      `Prefilled new listing with ${rec.recommended_listing_quantity} portion(s) at ${rec.recommended_discount_percent}% off.`,
    )
  }

  async function handleCreateListing(payload: CreateListingPayload) {
    await api.createListing(payload)
    notify('success', 'New surplus meal listing published to Student Marketplace!')
    await loadData()
    onDataChange()
  }

  async function handleUpdateListing(id: number, payload: UpdateListingPayload) {
    await api.updateListing(id, payload)
    notify('success', 'Listing updated — Student Marketplace synced!')
    await loadData()
    onDataChange()
  }

  async function handleToggleStatus(listing: Listing) {
    const nextStatus = listing.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
    try {
      await api.updateListing(listing.id, { status: nextStatus })
      notify('success', `Listing marked ${nextStatus === 'ACTIVE' ? 'Live' : 'Paused'}.`)
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Update failed')
    }
  }

  async function handleAdjustStock(listing: Listing, delta: number) {
    const next = Math.max(0, listing.quantity_remaining + delta)
    try {
      await api.updateListing(listing.id, { quantity_remaining: next })
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Stock update failed')
    }
  }

  async function handleDelete(listing: Listing) {
    if (
      !window.confirm(
        `Remove "${listing.title}"? Listings with reservation history will be safely deactivated to keep audit records intact.`,
      )
    ) {
      return
    }
    try {
      const res = await api.deleteListing(listing.id)
      notify('success', res.message)
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Delete failed')
    }
  }

  async function handleCollect(order: Order, enteredCode?: string) {
    try {
      await api.collectOrder(order.id, enteredCode || undefined)
      notify('success', `Verified handover for ${order.reservation_id}.`)
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Verification failed')
    }
  }

  async function handleCancel(order: Order) {
    try {
      await api.cancelOrder(order.id)
      notify('success', `Reservation ${order.reservation_id} cancelled; stock restored.`)
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Cancel failed')
    }
  }

  return (
    <>
      {activeRoute === 'listings' ? (
        <ManageListingsPage
          currentUser={currentUser}
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          onSelectRestaurantId={setSelectedRestaurantId}
          listings={listings}
          loading={loading}
          error={error}
          onRetry={loadData}
          onOpenCreate={openCreateModal}
          onEdit={openEditModal}
          onToggleStatus={handleToggleStatus}
          onAdjustStock={handleAdjustStock}
          onDelete={handleDelete}
        />
      ) : activeRoute === 'reservations' ? (
        <PartnerReservationsPage
          currentUser={currentUser}
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          onSelectRestaurantId={setSelectedRestaurantId}
          orders={orders}
          loading={loading}
          error={error}
          onRetry={loadData}
          onCollect={handleCollect}
          onCancel={handleCancel}
        />
      ) : activeRoute === 'intelligence' ? (
        <LastCallIntelligencePage
          currentUser={currentUser}
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          onSelectRestaurantId={setSelectedRestaurantId}
          listings={listings}
          analytics={analytics}
          loading={loading}
          error={error}
          onRetry={loadData}
          onApplyToExisting={handleApplyToExisting}
          onApplyToNew={handleApplyToNew}
        />
      ) : (
        <PartnerOverviewPage
          currentUser={currentUser}
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          onSelectRestaurantId={setSelectedRestaurantId}
          analytics={analytics}
          listings={listings}
          orders={orders}
          loading={loading}
          error={error}
          onRetry={loadData}
          onOpenCreate={openCreateModal}
          onNavigate={onNavigate}
        />
      )}

      {modalOpen && selectedRestaurant && (
        <ListingFormModal
          restaurantId={selectedRestaurant.id}
          restaurantName={selectedRestaurant.name}
          initialListing={editingListing}
          prefill={modalPrefill}
          onClose={() => {
            setModalOpen(false)
            setEditingListing(null)
            setModalPrefill(null)
          }}
          onCreate={handleCreateListing}
          onUpdate={handleUpdateListing}
        />
      )}
    </>
  )
}
