import { Home, ShoppingBag, Compass, Wallet, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const TABS = [
  { id: 'home',    label: 'Home',    Icon: Home },
  { id: 'planner', label: 'Order',   Icon: ShoppingBag },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'wallet',  label: 'Wallet',  Icon: Wallet },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function BottomNav() {
  const { state, navigate } = useApp();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40"
      style={{
        background: 'rgba(18,18,18,0.94)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '0.5px solid #2C2C2E',
      }}
    >
      <div className="flex max-w-2xl mx-auto">
        {TABS.map(({ id, label, Icon }) => {
          const active = state.currentScreen === id;
          return (
            <button
              key={id}
              onClick={() => navigate(id)}
              className="flex-1 flex flex-col items-center gap-0.5 py-2.5 relative"
            >
              <Icon
                size={22}
                strokeWidth={active ? 0 : 1.6}
                fill={active ? '#FC8019' : 'none'}
                stroke={active ? 'none' : '#888'}
              />
              <span
                className="text-[10px] font-semibold tracking-wide"
                style={{ color: active ? '#FC8019' : '#888' }}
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
