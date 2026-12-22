import { useEffect, useState } from 'react';
import { MapPin, ChevronDown, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees } from '../utils/budget.js';

const NAV_LINKS = [
  { id: 'home',    label: 'Home'    },
  { id: 'planner', label: 'Planner' },
  { id: 'explore', label: 'Explore' },
  { id: 'wallet',  label: 'Wallet'  },
  { id: 'profile', label: 'Profile' },
];

export function TopNav() {
  const { state, navigate, todayRemaining, runwayStatus } = useApp();
  const screen = state.currentScreen;
  const isHome = screen === 'home';

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Hero nav = transparent until 40px scroll, then white.
     All other screens = always white with shadow. */
  const isTransparent = isHome && !scrolled;

  const statusDotColor =
    runwayStatus.status === 'ahead'  ? '#1BA672' :
    runwayStatus.status === 'behind' ? '#E5484D' : '#F5A524';

  return (
    <header
      className="sticky top-0 z-40 w-full transition-all duration-300"
      style={isTransparent ? {
        background: 'transparent',
      } : {
        background: 'white',
        boxShadow: '0 1px 0 rgba(0,0,0,.06), 0 4px 16px rgba(0,0,0,.04)',
      }}
    >
      <div
        className="mx-auto h-16 flex items-center justify-between gap-4 px-4 md:px-8"
        style={{ maxWidth: 1200 }}
      >
        {/* ── Wordmark ───────────────────────────────── */}
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-1.5 shrink-0"
          aria-label="Runway home"
        >
          <span
            className="text-[22px] font-black tracking-tight"
            style={{
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              color: isTransparent ? 'white' : '#FF5200',
            }}
          >
            Runway
          </span>
        </button>

        {/* ── Location chip (desktop) ─────────────────── */}
        <button
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-700 transition-colors"
          style={{
            background: isTransparent ? 'rgba(255,255,255,.14)' : '#F6F6F8',
            border: isTransparent ? '1px solid rgba(255,255,255,.28)' : '1px solid #ECECF0',
            color: isTransparent ? 'white' : '#1B1B1F',
            fontWeight: 700,
          }}
        >
          <MapPin size={12} strokeWidth={2.5} />
          <span>Your hostel area</span>
          <ChevronDown size={11} strokeWidth={2.5} />
        </button>

        {/* ── Desktop nav links ───────────────────────── */}
        <nav className="hidden md:flex items-center gap-0.5">
          {NAV_LINKS.map(({ id, label }) => {
            const active = screen === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className="relative px-4 py-2 rounded-full text-sm font-semibold transition-all"
                style={{
                  color: isTransparent
                    ? active ? 'white' : 'rgba(255,255,255,.75)'
                    : active ? '#FF5200' : '#6B6B76',
                  background: isTransparent && active
                    ? 'rgba(255,255,255,.18)'
                    : 'transparent',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                }}
              >
                {label}
                {active && !isTransparent && (
                  <span
                    className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                    style={{ background: '#FF5200' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* ── Right: allowance pill + avatar ─────────── */}
        <div className="flex items-center gap-2">
          {/* Allowance pill */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full"
            style={isTransparent ? {
              background: 'rgba(255,255,255,.14)',
              border: '1px solid rgba(255,255,255,.28)',
            } : {
              background: '#FFF1EA',
              border: '1px solid rgba(255,82,0,.20)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full rw-pulse-dot shrink-0"
              style={{ background: isTransparent ? 'white' : statusDotColor }}
            />
            <span
              className="text-sm font-bold"
              style={{ color: isTransparent ? 'white' : '#FF5200', fontFamily: 'Plus Jakarta Sans' }}
            >
              {formatRupees(todayRemaining)} left
            </span>
          </div>

          {/* Mobile compact allowance */}
          <div
            className="flex sm:hidden items-center gap-1 px-2.5 py-1.5 rounded-full"
            style={isTransparent ? {
              background: 'rgba(255,255,255,.14)',
              border: '1px solid rgba(255,255,255,.28)',
            } : {
              background: '#FFF1EA',
              border: '1px solid rgba(255,82,0,.20)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: isTransparent ? 'white' : statusDotColor }}
            />
            <span
              className="text-xs font-bold"
              style={{ color: isTransparent ? 'white' : '#FF5200' }}
            >
              {formatRupees(todayRemaining)}
            </span>
          </div>

          {/* Avatar button (desktop) */}
          <button
            onClick={() => navigate('profile')}
            className="hidden md:flex w-9 h-9 rounded-full items-center justify-center text-sm font-black shrink-0 transition-all"
            style={isTransparent ? {
              background: 'rgba(255,255,255,.18)',
              border: '1.5px solid rgba(255,255,255,.32)',
              color: 'white',
            } : {
              background: '#FF5200',
              color: 'white',
            }}
            aria-label="Profile"
          >
            {state.user.name[0]?.toUpperCase()}
          </button>
        </div>
      </div>
    </header>
  );
}
