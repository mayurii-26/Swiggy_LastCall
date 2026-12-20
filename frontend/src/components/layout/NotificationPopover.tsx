import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, Clock, Sparkles, Store } from 'lucide-react'
import type { UserRole } from '../../types'

export interface AppNotification {
  id: string
  title: string
  body: string
  time: string
  kind: 'drop' | 'pickup' | 'ops'
  unread: boolean
}

function buildInitialNotifications(role: UserRole): AppNotification[] {
  if (role === 'STUDENT') {
    return [
      {
        id: 's1',
        title: 'Bakery Closing Magic Box dropped',
        body: 'Oven & Crumb posted 4 boxes at 66% off near Central Library.',
        time: '4m ago',
        kind: 'drop',
        unread: true,
      },
      {
        id: 's2',
        title: 'Pickup window reminder',
        body: 'Show code LC-4821 at The Midnight Wok before 23:30.',
        time: '18m ago',
        kind: 'pickup',
        unread: true,
      },
      {
        id: 's3',
        title: 'Hostel Ring flash deals live',
        body: 'Double Masala Chai + Bun Maska combo available until 00:30.',
        time: '1h ago',
        kind: 'drop',
        unread: false,
      },
    ]
  }
  if (role === 'PARTNER') {
    return [
      {
        id: 'p1',
        title: 'New reservation received',
        body: 'Aarav Sharma reserved 1x Fried Rice Bowl (code LC-4821).',
        time: '6m ago',
        kind: 'pickup',
        unread: true,
      },
      {
        id: 'p2',
        title: 'Low stock alert',
        body: 'Mediterranean Falafel Bowl has only 2 portions remaining.',
        time: '22m ago',
        kind: 'ops',
        unread: true,
      },
      {
        id: 'p3',
        title: 'Peak closing-hour window',
        body: 'LastCall drops posted between 21:00–22:00 sell out 2.1× faster.',
        time: '2h ago',
        kind: 'drop',
        unread: false,
      },
    ]
  }
  return [
    {
      id: 'a1',
      title: 'Daily waste target reached',
      body: 'Campus outlets crossed 18 kg of surplus food rescued this week.',
      time: '12m ago',
      kind: 'ops',
      unread: true,
    },
    {
      id: 'a2',
      title: '3 reservations awaiting pickup',
      body: 'Active handovers queued across Hostel Ring & Academic Hub.',
      time: '35m ago',
      kind: 'pickup',
      unread: true,
    },
    {
      id: 'a3',
      title: 'All 6 partner kitchens healthy',
      body: 'SQLite inventory sync running with zero listing conflicts.',
      time: '3h ago',
      kind: 'drop',
      unread: false,
    },
  ]
}

export function NotificationPopover({ role }: { role: UserRole }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<AppNotification[]>(() => buildInitialNotifications(role))
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setItems(buildInitialNotifications(role))
  }, [role])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const unreadCount = items.filter((n) => n.unread).length

  function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E3DC] bg-white text-[#5E5A54] transition hover:bg-[#FAF8F5] hover:text-[#1F1D1A] cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[#FC8019] ring-2 ring-white" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E8E3DC] bg-white shadow-xl sm:w-96 z-50">
          <div className="flex items-center justify-between border-b border-[#E8E3DC] px-4 py-3">
            <div>
              <p className="font-display text-sm font-bold text-[#1F1D1A]">Notifications</p>
              <p className="text-[11px] text-[#8A847C]">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#FC8019] hover:bg-[#FFF4EA] cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-[#F0ECE6] overflow-y-auto">
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() =>
                  setItems((prev) =>
                    prev.map((x) => (x.id === n.id ? { ...x, unread: false } : x)),
                  )
                }
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#FAF8F5] cursor-pointer ${
                  n.unread ? 'bg-[#FFFBF7]' : 'bg-white'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    n.kind === 'drop'
                      ? 'bg-[#FFF4EA] text-[#FC8019]'
                      : n.kind === 'pickup'
                        ? 'bg-[#FFFBEB] text-[#B45309]'
                        : 'bg-[#ECFDF3] text-[#15803D]'
                  }`}
                >
                  {n.kind === 'drop' ? (
                    <Sparkles className="h-4 w-4" />
                  ) : n.kind === 'pickup' ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <Store className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#1F1D1A]">{n.title}</p>
                    <span className="shrink-0 text-[10px] font-medium text-[#8A847C]">
                      {n.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#5E5A54]">{n.body}</p>
                </div>
                {n.unread && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FC8019]" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
