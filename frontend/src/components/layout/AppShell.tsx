import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ChevronDown,
  Flame,
  GraduationCap,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Store,
  X,
  Check,
  Wifi,
  WifiOff,
  Sparkles,
} from 'lucide-react'
import type { HealthResponse, Restaurant, User, UserRole } from '../../types'
import { CAMPUSES, ROLE_META, ROLE_NAV_ITEMS, type CampusOption } from '../../lib/navigation'
import { cleanDisplayLabel } from '../../lib/format'
import { NotificationPopover } from './NotificationPopover'
import { SearchModal } from './SearchModal'

interface AppShellProps {
  currentUser: User | null
  demoUsers: User[]
  campus: CampusOption
  activeRoute: string
  health: HealthResponse | null
  healthError: boolean
  onCampusChange: (campus: CampusOption) => void
  onRoleChange: (role: UserRole) => void
  onUserChange: (user: User) => void
  onNavigate: (routeId: string) => void
  onGlobalSearch: (query: string) => void
  onSelectRestaurant: (restaurant: Restaurant) => void
  onRefreshHealth: () => void
  children: ReactNode
}

const ROLE_ICON: Record<UserRole, typeof GraduationCap> = {
  STUDENT: GraduationCap,
  PARTNER: Store,
  ADMIN: ShieldCheck,
}

export function AppShell({
  currentUser,
  demoUsers,
  campus,
  activeRoute,
  health,
  healthError,
  onCampusChange,
  onRoleChange,
  onUserChange,
  onNavigate,
  onGlobalSearch,
  onSelectRestaurant,
  onRefreshHealth,
  children,
}: AppShellProps) {
  const role: UserRole = currentUser?.role ?? 'STUDENT'
  const navItems = ROLE_NAV_ITEMS[role]
  const usesSidebar = role === 'PARTNER' || role === 'ADMIN'

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [campusOpen, setCampusOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  const campusRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (campusRef.current && !campusRef.current.contains(e.target as Node)) {
        setCampusOpen(false)
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const initials = (currentUser?.name || 'LC')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)

  return (
    <div className="min-h-screen bg-white text-[#1C1C1C]">
      {/* Promo Banner */}
      <div className="promo-banner flex items-center justify-center gap-2 py-2 px-4 text-center">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>Up to <strong>66% off</strong> on surplus campus meals — rescued fresh, every evening</span>
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#E9E2D8] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Mobile drawer + Brand + Campus */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E9E2D8] text-[#686B76] hover:bg-[#F8F4F0] lg:hidden cursor-pointer transition"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => onNavigate(ROLE_META[role].defaultRoute)}
              className="flex shrink-0 items-center gap-2 text-left cursor-pointer group"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-[0_2px_8px_rgba(252,128,25,0.35)] group-hover:shadow-[0_4px_14px_rgba(252,128,25,0.45)] transition-shadow">
                <Flame className="h-5 w-5" />
              </div>
              <div className="leading-none">
                <div className="font-display text-[17px] font-extrabold tracking-tight text-[#1C1C1C]">
                  Last<span className="text-[#FC8019]">Call</span>
                </div>
                <div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#93959F]">
                  Swiggy Campus
                </div>
              </div>
            </button>

            <div className="hidden h-7 w-px bg-[#E9E2D8] md:block mx-1" />

            {/* Campus Selector */}
            <div className="relative hidden md:block" ref={campusRef}>
              <button
                onClick={() => setCampusOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-[#F8F4F0] cursor-pointer"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#FC8019]" />
                <div className="leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="text-[13px] font-bold text-[#1C1C1C]">{campus.shortName}</span>
                    <ChevronDown className={`h-3.5 w-3.5 text-[#93959F] transition-transform ${campusOpen ? 'rotate-180' : ''}`} />
                  </div>
                  <div className="text-[11px] font-medium text-[#93959F]">{campus.city}</div>
                </div>
              </button>

              {campusOpen && (
                <div className="absolute left-0 mt-2 w-72 overflow-hidden rounded-2xl border border-[#E9E2D8] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.14)] z-50 fade-in">
                  <div className="border-b border-[#F0EBE4] px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#93959F]">
                      Select Campus
                    </p>
                  </div>
                  <div className="p-1.5">
                    {CAMPUSES.map((c) => {
                      const active = c.id === campus.id
                      return (
                        <button
                          key={c.id}
                          onClick={() => {
                            onCampusChange(c)
                            setCampusOpen(false)
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                            active ? 'bg-[#FFF4EA]' : 'hover:bg-[#F8F4F0]'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold text-[#1C1C1C]">{c.name}</p>
                            <p className="text-[11px] text-[#93959F]">{c.outletsLabel}</p>
                          </div>
                          {active && <Check className="h-4 w-4 text-[#FC8019]" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center: Student Nav OR Search */}
          {!usesSidebar ? (
            <nav className="hidden items-center gap-0.5 lg:flex">
              {navItems.map((item) => {
                const active = activeRoute === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`relative rounded-xl px-4 py-2 text-[13px] font-semibold transition cursor-pointer ${
                      active
                        ? 'text-[#FC8019]'
                        : 'text-[#686B76] hover:bg-[#F8F4F0] hover:text-[#1C1C1C]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-[#FC8019]" />
                    )}
                  </button>
                )
              })}
            </nav>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden h-10 w-full max-w-sm items-center justify-between gap-2 rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-3.5 text-sm text-[#93959F] transition hover:border-[#FC8019]/40 hover:bg-white lg:flex cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-4 w-4" />
                Search meals, drops, or outlets...
              </span>
              <kbd className="rounded-md border border-[#E9E2D8] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#686B76]">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Right: Search icon, Role Switcher, Notifications, Account */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[#E9E2D8] bg-white text-[#686B76] transition hover:bg-[#F8F4F0] hover:text-[#1C1C1C] hover:border-[#FC8019]/30 cursor-pointer ${
                usesSidebar ? 'lg:hidden' : ''
              }`}
              aria-label="Search campus meals"
              title="Search (Ctrl+K)"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Role Switcher */}
            <div className="hidden items-center rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] p-0.5 sm:flex">
              {(['STUDENT', 'PARTNER', 'ADMIN'] as UserRole[]).map((r) => {
                const Icon = ROLE_ICON[r]
                const active = role === r
                return (
                  <button
                    key={r}
                    onClick={() => onRoleChange(r)}
                    className={`inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#1C1C1C] shadow-[0_1px_3px_rgba(0,0,0,0.10)]'
                        : 'text-[#686B76] hover:text-[#1C1C1C]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FC8019]' : ''}`} />
                    {r === 'PARTNER' ? (
                      <>
                        <span className="xl:hidden">Partner</span>
                        <span className="hidden xl:inline">Restaurant</span>
                      </>
                    ) : r === 'STUDENT' ? (
                      'Student'
                    ) : (
                      'Admin'
                    )}
                  </button>
                )
              })}
            </div>

            <NotificationPopover role={role} />

            {/* Account Menu */}
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setAccountOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-[#E9E2D8] bg-white p-1 pr-2.5 transition hover:bg-[#F8F4F0] hover:border-[#FC8019]/30 cursor-pointer"
                aria-label="Account menu"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#FC8019] to-[#D55E00] text-[11px] font-bold text-white shadow-sm">
                  {initials}
                </div>
                <ChevronDown className={`hidden h-3.5 w-3.5 text-[#93959F] sm:block transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-[#E9E2D8] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.14)] z-50 fade-in">
                  {currentUser && (
                    <div className="border-b border-[#F0EBE4] bg-[#FFFBF6] px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FC8019] to-[#D55E00] text-sm font-bold text-white shadow">
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#1C1C1C]">
                            {cleanDisplayLabel(currentUser.name)}
                          </p>
                          <p className="text-xs text-[#686B76]">
                            {cleanDisplayLabel(currentUser.campus_unit)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={onRefreshHealth}
                        className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
                          health && !healthError
                            ? 'border-[#BDECD5] bg-[#ECFDF3] text-[#0F8A65] hover:bg-[#DCFCE7]'
                            : 'border-[#F2C6C2] bg-[#FEF3F2] text-[#B42318] hover:bg-[#FDE8E7]'
                        }`}
                      >
                        {health && !healthError ? (
                          <>
                            <Wifi className="h-3 w-3" />
                            API Connected · SQLite
                          </>
                        ) : (
                          <>
                            <WifiOff className="h-3 w-3" />
                            Backend Offline — Retry
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="px-3 pt-3 pb-1">
                    <p className="px-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#93959F]">
                      Switch Account
                    </p>
                  </div>
                  <div className="max-h-64 space-y-0.5 overflow-y-auto p-1.5 pb-2">
                    {demoUsers.map((u) => {
                      const selected = u.id === currentUser?.id
                      return (
                        <button
                          key={u.id}
                          onClick={() => {
                            onUserChange(u)
                            setAccountOpen(false)
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${
                            selected ? 'bg-[#FFF4EA]' : 'hover:bg-[#F8F4F0]'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate text-xs font-bold text-[#1C1C1C]">
                              {cleanDisplayLabel(u.name)}
                            </p>
                            <p className="truncate text-[11px] text-[#93959F]">
                              {cleanDisplayLabel(u.campus_unit)}
                            </p>
                          </div>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            selected ? 'border-[#FCD5B5] bg-[#FFF4EA] text-[#C25900]' : 'border-[#E9E2D8] bg-white text-[#686B76]'
                          }`}>
                            {u.role === 'STUDENT'
                              ? 'Student'
                              : u.role === 'PARTNER'
                                ? 'Partner'
                                : 'Admin'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Body Frame */}
      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar for Partner & Admin */}
        {usesSidebar && (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-[#E9E2D8] bg-white p-4 lg:flex">
            <div className="mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFF4EA] to-[#FFECD8] border border-[#FCD5B5] px-4 py-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#FC8019]">
                {ROLE_META[role].badge}
              </p>
              <p className="mt-0.5 font-display text-sm font-extrabold text-[#1C1C1C]">
                {ROLE_META[role].label}
              </p>
              <p className="text-[11px] font-medium text-[#686B76]">{campus.shortName}</p>
            </div>

            <nav className="flex-1 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = activeRoute === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#FFF4EA] text-[#C25900] border border-[#FCD5B5]'
                        : 'text-[#686B76] border border-transparent hover:bg-[#F8F4F0] hover:text-[#1C1C1C]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FC8019]' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </nav>

            <div className="mt-auto border-t border-[#F0EBE4] pt-3">
              <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[#93959F]">
                <span>Backend status</span>
                <button
                  onClick={onRefreshHealth}
                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer transition ${
                    health && !healthError ? 'text-[#0F8A65]' : 'text-[#B42318]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      health && !healthError ? 'bg-[#0F8A65]' : 'bg-[#B42318]'
                    } ${health && !healthError ? 'urgency-dot' : ''}`}
                  />
                  {health && !healthError ? 'Live' : 'Offline'}
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Main Content */}
        <main
          className={`min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 bg-[#F8F4F0] ${
            !usesSidebar ? 'pb-24 lg:pb-12' : 'pb-12'
          }`}
        >
          <div className={usesSidebar ? 'mx-auto max-w-6xl' : 'mx-auto max-w-7xl'}>
            {children}
            <footer className="mt-12 border-t border-[#E9E2D8] pt-5 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#93959F]">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FC8019]">
                    <Flame className="h-3.5 w-3.5 text-white" />
                  </div>
                  <span className="font-semibold text-[#686B76]">Swiggy LastCall – Campus Edition</span>
                </div>
                <span>Prototype · seeded listings · simulated payments · no real charge</span>
              </div>
            </footer>
          </div>
        </main>
      </div>

      {/* Student Mobile Bottom Nav */}
      {!usesSidebar && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-[#E9E2D8] bg-white px-2 shadow-[0_-2px_12px_rgba(0,0,0,0.07)] lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeRoute === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  active ? 'text-[#FC8019]' : 'text-[#93959F]'
                }`}
              >
                <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${active ? 'bg-[#FFF4EA]' : ''}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span>{item.shortLabel || item.label}</span>
              </button>
            )
          })}
        </nav>
      )}

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="fixed inset-0 bg-[#1C1C1C]/50 backdrop-blur-[2px]" />
          <div
            className="relative flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E9E2D8] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-[0_2px_8px_rgba(252,128,25,0.35)]">
                  <Flame className="h-5 w-5" />
                </div>
                <span className="font-display text-[17px] font-extrabold text-[#1C1C1C]">
                  Last<span className="text-[#FC8019]">Call</span>
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E9E2D8] text-[#686B76] hover:bg-[#F8F4F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Role switcher */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#93959F]">
                  Workspace Role
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F8F4F0] p-1">
                  {(['STUDENT', 'PARTNER', 'ADMIN'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        onRoleChange(r)
                        setMobileMenuOpen(false)
                      }}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        role === r ? 'bg-white text-[#1C1C1C] shadow-sm' : 'text-[#686B76]'
                      }`}
                    >
                      {r === 'PARTNER' ? 'Partner' : r === 'STUDENT' ? 'Student' : 'Admin'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campus selector */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#93959F]">
                  Campus
                </p>
                <select
                  value={campus.id}
                  onChange={(e) => {
                    const found = CAMPUSES.find((c) => c.id === e.target.value)
                    if (found) onCampusChange(found)
                  }}
                  className="w-full rounded-xl border border-[#E9E2D8] bg-[#F8F4F0] px-3 py-2.5 text-sm font-semibold text-[#1C1C1C] outline-none"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Nav links */}
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#93959F]">
                  {ROLE_META[role].label} Navigation
                </p>
                <nav className="space-y-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const active = activeRoute === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onNavigate(item.id)
                          setMobileMenuOpen(false)
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                          active
                            ? 'bg-[#FFF4EA] text-[#C25900] border border-[#FCD5B5]'
                            : 'text-[#686B76] hover:bg-[#F8F4F0]'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-[#FC8019]' : ''}`} />
                        {item.label}
                      </button>
                    )
                  })}
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectQuery={onGlobalSearch}
        onSelectRestaurant={onSelectRestaurant}
      />
    </div>
  )
}
