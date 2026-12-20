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
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A]">
      {/* Shared Top Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#E8E3DC] bg-white">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Mobile drawer button + Brand + Campus Selector */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8E3DC] text-[#5E5A54] hover:bg-[#FAF8F5] lg:hidden cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => onNavigate(ROLE_META[role].defaultRoute)}
              className="flex shrink-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white">
                <Flame className="h-5 w-5" />
              </div>
              <div className="leading-none">
                <div className="font-display text-[15px] font-extrabold tracking-tight text-[#1F1D1A]">
                  Last<span className="text-[#FC8019]">Call</span>
                </div>
                <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A847C]">
                  Swiggy Campus
                </div>
              </div>
            </button>

            <div className="hidden h-6 w-px bg-[#E8E3DC] md:block" />

            {/* Campus Selector */}
            <div className="relative hidden md:block" ref={campusRef}>
              <button
                onClick={() => setCampusOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-[#F3F0EB] cursor-pointer"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#FC8019]" />
                <div className="leading-tight">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#1F1D1A]">
                    <span>{campus.shortName}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#8A847C]" />
                  </div>
                  <div className="text-[11px] font-medium text-[#8A847C]">{campus.city}</div>
                </div>
              </button>

              {campusOpen && (
                <div className="absolute left-0 mt-2 w-72 overflow-hidden rounded-2xl border border-[#E8E3DC] bg-white shadow-xl z-50">
                  <div className="border-b border-[#E8E3DC] px-4 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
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
                            active ? 'bg-[#FFF4EA]' : 'hover:bg-[#FAF8F5]'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1F1D1A]">{c.name}</p>
                            <p className="text-[11px] text-[#8A847C]">{c.outletsLabel}</p>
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

          {/* Center: Student Horizontal Nav OR Global Search */}
          {!usesSidebar ? (
            <nav className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => {
                const active = activeRoute === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#FFF4EA] text-[#C25900]'
                        : 'text-[#5E5A54] hover:bg-[#F3F0EB] hover:text-[#1F1D1A]'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </nav>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-full max-w-sm items-center justify-between gap-2 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 text-xs text-[#8A847C] transition hover:border-[#D6CFC5] lg:flex cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                Search meals, drops, or outlets...
              </span>
              <kbd className="rounded border border-[#E8E3DC] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#5E5A54]">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Right: Search Icon (Student / mobile), Role Switcher, Notifications, Account */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E3DC] bg-white text-[#5E5A54] transition hover:bg-[#FAF8F5] hover:text-[#1F1D1A] cursor-pointer ${
                usesSidebar ? 'lg:hidden' : ''
              }`}
              aria-label="Search campus meals"
              title="Search (Ctrl+K)"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Role Switcher */}
            <div className="hidden items-center rounded-xl border border-[#E8E3DC] bg-[#F3F0EB] p-0.5 sm:flex">
              {(['STUDENT', 'PARTNER', 'ADMIN'] as UserRole[]).map((r) => {
                const Icon = ROLE_ICON[r]
                const active = role === r
                return (
                  <button
                    key={r}
                    onClick={() => onRoleChange(r)}
                    className={`inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#1F1D1A] shadow-[0_1px_2px_rgba(31,29,26,0.08)]'
                        : 'text-[#5E5A54] hover:text-[#1F1D1A]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FC8019]' : ''}`} />
                    {r === 'PARTNER' ? (
                      <>
                        <span className="xl:hidden">Partner</span>
                        <span className="hidden xl:inline">Restaurant Partner</span>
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

            {/* Profile / Demo Account Menu */}
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setAccountOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-[#E8E3DC] bg-white p-1 pr-2 transition hover:bg-[#FAF8F5] cursor-pointer"
                aria-label="Account menu"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1F1D1A] text-[11px] font-bold text-white">
                  {initials}
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#8A847C] sm:block" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-[#E8E3DC] bg-white shadow-xl z-50">
                  {currentUser && (
                    <div className="border-b border-[#E8E3DC] bg-[#FAF8F5] px-4 py-3">
                      <p className="text-sm font-bold text-[#1F1D1A]">
                        {cleanDisplayLabel(currentUser.name)}
                      </p>
                      <p className="text-xs text-[#5E5A54]">
                        {cleanDisplayLabel(currentUser.campus_unit)}
                      </p>
                      <button
                        onClick={onRefreshHealth}
                        className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                          health && !healthError
                            ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                            : 'border-[#F2C6C2] bg-[#FEF3F2] text-[#B42318]'
                        }`}
                      >
                        {health && !healthError ? (
                          <>
                            <Wifi className="h-3 w-3" />
                            API Connected • SQLite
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

                  <div className="px-3 pt-2.5 pb-1">
                    <p className="px-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                      Switch Account
                    </p>
                  </div>
                  <div className="max-h-64 space-y-0.5 overflow-y-auto p-1.5">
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
                            selected ? 'bg-[#FFF4EA]' : 'hover:bg-[#FAF8F5]'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate text-xs font-bold text-[#1F1D1A]">
                              {cleanDisplayLabel(u.name)}
                            </p>
                            <p className="truncate text-[11px] text-[#8A847C]">
                              {cleanDisplayLabel(u.campus_unit)}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-[#E8E3DC] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5E5A54]">
                            {u.role === 'STUDENT'
                              ? 'Student'
                              : u.role === 'PARTNER'
                                ? 'Restaurant Partner'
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
        {/* Persistent Sidebar for Partner & Admin (Desktop) */}
        {usesSidebar && (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-[#E8E3DC] bg-white p-4 lg:flex">
            <div className="mb-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#FC8019]">
                {ROLE_META[role].badge}
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-[#1F1D1A]">
                {ROLE_META[role].label}
              </p>
              <p className="text-[11px] text-[#8A847C]">{campus.shortName}</p>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = activeRoute === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#FFF4EA] text-[#C25900] border border-[#FCD5B5]'
                        : 'text-[#5E5A54] border border-transparent hover:bg-[#FAF8F5] hover:text-[#1F1D1A]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FC8019]' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </nav>

            <div className="mt-auto border-t border-[#E8E3DC] pt-3">
              <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[#8A847C]">
                <span>Backend status</span>
                <button
                  onClick={onRefreshHealth}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                    health && !healthError ? 'text-[#15803D]' : 'text-[#B42318]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      health && !healthError ? 'bg-[#15803D]' : 'bg-[#B42318]'
                    }`}
                  />
                  {health && !healthError ? 'Live' : 'Offline'}
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Main Content Slot */}
        <main
          className={`min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 ${
            !usesSidebar ? 'pb-24 lg:pb-12' : 'pb-12'
          }`}
        >
          <div className={usesSidebar ? 'mx-auto max-w-6xl' : 'mx-auto max-w-7xl'}>
            {children}
            <footer className="mt-12 border-t border-[#E8E3DC] pt-4 text-[11px] leading-relaxed text-[#8A847C] flex flex-wrap items-center justify-between gap-2">
              <span>Swiggy LastCall – Campus Edition</span>
              <span>
                Prototype using seeded sample listings and simulated payments (no real charge).
              </span>
            </footer>
          </div>
        </main>
      </div>

      {/* Student Mobile Bottom Navigation */}
      {!usesSidebar && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-[#E8E3DC] bg-white px-2 lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeRoute === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  active ? 'text-[#FC8019]' : 'text-[#8A847C]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel || item.label}</span>
              </button>
            )
          })}
        </nav>
      )}

      {/* Mobile Slide-Over Navigation Drawer (All Roles) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="fixed inset-0 bg-[#1F1D1A]/40" />
          <div
            className="relative flex w-80 max-w-[85vw] flex-col bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E8E3DC] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FC8019] text-white">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="font-display text-base font-extrabold text-[#1F1D1A]">
                  Last<span className="text-[#FC8019]">Call</span>
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5E5A54] hover:bg-[#F3F0EB]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Role switcher inside drawer */}
            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                Workspace Role
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F3F0EB] p-1">
                {(['STUDENT', 'PARTNER', 'ADMIN'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      onRoleChange(r)
                      setMobileMenuOpen(false)
                    }}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      role === r ? 'bg-white text-[#1F1D1A] shadow-xs' : 'text-[#5E5A54]'
                    }`}
                  >
                    {r === 'PARTNER' ? 'Partner' : r === 'STUDENT' ? 'Student' : 'Admin'}
                  </button>
                ))}
              </div>
            </div>

            {/* Campus selector inside drawer */}
            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                Campus
              </p>
              <select
                value={campus.id}
                onChange={(e) => {
                  const found = CAMPUSES.find((c) => c.id === e.target.value)
                  if (found) onCampusChange(found)
                }}
                className="w-full rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1F1D1A] outline-none"
              >
                {CAMPUSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Nav links */}
            <nav className="mt-5 flex-1 space-y-1">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
                {ROLE_META[role].label} Navigation
              </p>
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
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? 'bg-[#FFF4EA] text-[#C25900] border border-[#FCD5B5]'
                        : 'text-[#5E5A54] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                )
              })}
            </nav>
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
