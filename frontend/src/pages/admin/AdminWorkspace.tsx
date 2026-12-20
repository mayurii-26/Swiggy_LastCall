import { useCallback, useEffect, useState } from 'react'
import type { AdminAnalytics, Listing, Order, Restaurant } from '../../types'
import type { CampusOption } from '../../lib/navigation'
import { api } from '../../lib/api'
import { AdminOverviewPage } from './AdminOverviewPage'
import { AdminRestaurantsPage } from './AdminRestaurantsPage'
import { AdminListingsPage } from './AdminListingsPage'
import { AdminReservationsPage } from './AdminReservationsPage'
import { AdminAnalyticsPage } from './AdminAnalyticsPage'

interface AdminWorkspaceProps {
  campus: CampusOption
  activeRoute: string
  onNavigate: (route: string) => void
  notify: (type: 'success' | 'error', text: string) => void
  onDataChange: () => void
}

export function AdminWorkspace({
  campus,
  activeRoute,
  onNavigate,
  notify,
  onDataChange,
}: AdminWorkspaceProps) {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [aData, rData, lData, oData] = await Promise.all([
        api.getAdminAnalytics(),
        api.getRestaurants(),
        api.getListings({ active_only: false, sort: 'newest' }),
        api.getOrders(),
      ])
      setAnalytics(aData)
      setRestaurants(rData)
      setListings(lData)
      setOrders(oData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleToggleRestaurant(r: Restaurant) {
    try {
      await api.updateRestaurant(r.id, { is_active: !r.is_active })
      notify('success', `${r.name} is now ${!r.is_active ? 'Active' : 'Paused'}.`)
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not update outlet')
    }
  }

  async function handleResetDemo() {
    if (!window.confirm('Reset all SQLite tables back to default seeded campus demo data?')) return
    setResetting(true)
    try {
      await api.resetDemoData()
      notify('success', 'Demo database reset cleanly.')
      await loadData()
      onDataChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Reset failed')
    } finally {
      setResetting(false)
    }
  }

  if (activeRoute === 'restaurants') {
    return (
      <AdminRestaurantsPage
        restaurants={restaurants}
        loading={loading}
        error={error}
        onRetry={loadData}
        onToggleActive={handleToggleRestaurant}
      />
    )
  }

  if (activeRoute === 'listings') {
    return (
      <AdminListingsPage
        listings={listings}
        loading={loading}
        error={error}
        onRetry={loadData}
      />
    )
  }

  if (activeRoute === 'reservations') {
    return (
      <AdminReservationsPage
        orders={orders}
        loading={loading}
        error={error}
        onRetry={loadData}
      />
    )
  }

  if (activeRoute === 'analytics') {
    return (
      <AdminAnalyticsPage
        analytics={analytics}
        loading={loading}
        error={error}
        resetting={resetting}
        onRetry={loadData}
        onResetDemo={handleResetDemo}
      />
    )
  }

  return (
    <AdminOverviewPage
      campus={campus}
      analytics={analytics}
      loading={loading}
      error={error}
      onRetry={loadData}
      onNavigate={onNavigate}
    />
  )
}
