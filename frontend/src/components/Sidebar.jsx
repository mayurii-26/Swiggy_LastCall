import { Home, ShoppingBag, Compass, Wallet, User, Plane, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees } from '../utils/budget.js';

const NAV = [
  { id: 'home',    label: 'Home',    Icon: Home },
  { id: 'planner', label: 'Order',   Icon: ShoppingBag },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'wallet',  label: 'Wallet',  Icon: Wallet },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function Sidebar() {
  const { state, navigate, todayRemaining, remaining, runwayStatus } = useApp();

  const pct = Math.min(100, Math.round((state.spentSoFar / state.user.monthlyBudget) * 100));
  const barColor = runwayStatus.status === 'ahead' ? '#48C479' : runwayStatus.status === 'behind' ? '#DB7C38' : '#FC8019';
  const statusColor = runwayStatus.status === 'ahead' ? 'text-[#48C479]' : runwayStatus.status === 'behind' ? 'text-[#DB7C38]' : 'text-[#FC8019]';

  return (
    <aside
      className="fixed top-0 left-0 h-full w-64 lg:w-72 flex flex-col z-30"
      style={{ background: '#1C1C1E', borderRight: '1px solid #2C2C2E' }}
    >
      {/* Logo */}
      <div className="px-5 pt-6 pb-4" style={{ borderBottom: '1px solid #2C2C2E' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#FC8019] rounded-xl flex items-center justify-center">
            <Plane size={18} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white" style={{ fontFamily: 'Plus Jakarta Sans, Inter, sans-serif' }}>Runway</span>
            <p className="text-xs text-[#6A6A6A] leading-none mt-0.5">AI Food Budget</p>
          </div>
        </div>
      </div>

      {/* Budget card */}
      <div className="mx-4 mt-4 rounded-2xl p-4" style={{ background: '#2A2A2A', border: '1px solid #3A3A3C' }}>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-[#A0A0A0]">Today's left</span>
          <span className={`text-xs font-bold ${statusColor}`}>{runwayStatus.label}</span>
        </div>
        <p className="text-2xl font-bold text-white tabular-nums">{formatRupees(todayRemaining)}</p>
        <div className="flex justify-between mt-2 text-xs text-[#6A6A6A]">
          <span>Day {state.dayOfMonth}/{state.daysInMonth}</span>
          <span>{formatRupees(remaining)} left</span>
        </div>
        <div className="mt-2.5 h-1.5 rounded-full overflow-hidden" style={{ background: '#3A3A3C' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, background: barColor }}
          />
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ id, label, Icon }) => {
          const active = state.currentScreen === id;
          return (
            <button
              key={id}
              onClick={() => navigate(id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{
                background: active ? 'rgba(252,128,25,0.12)' : 'transparent',
                color: active ? '#FC8019' : '#A0A0A0',
              }}
            >
              <Icon
                size={18}
                strokeWidth={active ? 0 : 1.8}
                fill={active ? '#FC8019' : 'none'}
                stroke={active ? 'none' : '#A0A0A0'}
              />
              {label}
              {id === 'wallet' && state.treatFund > 0 && (
                <span className="ml-auto text-[11px] bg-[#FC8019] text-white px-2 py-0.5 rounded-full font-bold">
                  {formatRupees(state.treatFund)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User row */}
      <div className="px-4 pb-5 pt-3" style={{ borderTop: '1px solid #2C2C2E' }}>
        <button
          onClick={() => navigate('profile')}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-xl transition-colors hover:bg-[#2A2A2A]"
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
            style={{ background: 'linear-gradient(135deg,#FC8019,#D7385E)' }}
          >
            {state.user.name[0]?.toUpperCase()}
          </div>
          <div className="text-left min-w-0">
            <p className="text-sm font-semibold text-white leading-none truncate">{state.user.name}</p>
            <p className="text-xs text-[#6A6A6A] mt-0.5">{formatRupees(state.user.monthlyBudget)}/month</p>
          </div>
          <TrendingUp size={14} className={`ml-auto shrink-0 ${statusColor}`} />
        </button>
      </div>
    </aside>
  );
}
