import { Home, ShoppingBag, Compass, Wallet, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const TABS = [
  { id: 'home',    label: 'Home',    Icon: Home },
  { id: 'planner', label: 'Order',   Icon: ShoppingBag },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'wallet',  label: 'Wallet',  Icon: Wallet },
  { id: 'profile', label: 'Me',      Icon: User },
];

export function FloatingBottomNav() {
  const { state, navigate } = useApp();
  const screen = state.currentScreen;

  return (
    <nav
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 md:hidden"
      style={{ width: 'calc(100% - 32px)', maxWidth: 480 }}
      aria-label="Main navigation"
    >
      <div
        className="rw-bottom-nav flex items-center justify-around px-2 py-2"
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = screen === id;
          return (
            <button
              key={id}
              onClick={() => navigate(id)}
              className="flex flex-col items-center gap-0.5 min-w-[52px] min-h-[44px] justify-center transition-all"
              style={{ WebkitTapHighlightColor: 'transparent' }}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
            >
              <div
                className="flex items-center justify-center transition-all duration-200"
                style={{
                  width:  active ? 52 : 36,
                  height: 32,
                  borderRadius: 999,
                  background: active ? '#FF5200' : 'transparent',
                  boxShadow: active ? '0 2px 10px rgba(255,82,0,.30)' : 'none',
                }}
              >
                <Icon
                  size={18}
                  stroke={active ? 'white' : '#6B6B76'}
                  strokeWidth={active ? 2.5 : 1.8}
                />
              </div>
              <span
                className="text-[9px] font-bold tracking-wide"
                style={{ color: active ? '#FF5200' : '#9B9B9B' }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
