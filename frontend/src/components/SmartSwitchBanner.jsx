import { Zap } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees } from '../utils/budget.js';
import { RESCUE_BASKET } from '../data/mock.js';

export function SmartSwitchBanner() {
  const { smartSwitchNeeded, navigate } = useApp();
  if (!smartSwitchNeeded) return null;

  const basketTotal = RESCUE_BASKET.reduce((s, i) => s + i.price, 0);

  return (
    <button
      onClick={() => navigate('explore')}
      className="glass-amber w-full flex items-center gap-3 px-5 py-4 text-left rw-lift"
      style={{ border: 'none' }}
      aria-label="Smart switch: view grocery basket"
    >
      <div
        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        style={{ background: 'rgba(245,165,36,.22)', border: '1px solid rgba(245,165,36,.30)' }}
      >
        <Zap size={18} style={{ color: '#F5A524' }} strokeWidth={2.5} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-black" style={{ color: '#1B1B1F' }}>Smart Switch suggested</p>
        <p className="text-xs mt-0.5" style={{ color: '#9A5F00' }}>
          Stock up on groceries for <span className="font-bold">{formatRupees(basketTotal)}</span> instead.
        </p>
      </div>
      <span className="text-xs font-bold px-3 py-1.5 rounded-full shrink-0"
        style={{ background: '#1B1B1F', color: 'white' }}>
        Switch now
      </span>
    </button>
  );
}
