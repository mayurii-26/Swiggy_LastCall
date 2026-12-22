import { useState } from 'react';
import { TrendingUp, Gift, PiggyBank, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees } from '../utils/budget.js';

/* ─── Mini bar chart (savings history) ──────────────────── */
function MiniBarChart({ data }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <div className="flex items-end gap-2 h-20" role="img" aria-label="Savings bar chart">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1">
          <div
            className="w-full rounded-t-md transition-all duration-500"
            style={{
              height: `${(d.amount / max) * 100}%`,
              background: '#1BA672',
              opacity: 0.6 + 0.4 * (i / (data.length - 1 || 1)),
              minHeight: 4,
            }}
          />
          <span className="text-[9px] font-bold" style={{ color: '#9B9B9B' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function HistoryItem({ item }) {
  return (
    <div
      className="flex items-center gap-3 py-3.5"
      style={{ borderBottom: '1px solid #ECECF0' }}
    >
      <div
        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        style={{ background: '#DFF6EA' }}
      >
        <TrendingUp size={16} style={{ color: '#1BA672' }} strokeWidth={2.5} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate" style={{ color: '#1B1B1F' }}>{item.label}</p>
        <p className="text-xs mt-0.5" style={{ color: '#9B9B9B' }}>{item.date}</p>
      </div>
      <span className="rw-money text-sm font-bold shrink-0" style={{ color: '#1BA672' }}>
        +{formatRupees(item.amount)}
      </span>
    </div>
  );
}

export function WalletScreen() {
  const { state, dispatch, notify, dailyAllowance } = useApp();
  const [showUseDialog, setShowUseDialog] = useState(false);
  const [useAmount, setUseAmount] = useState('');

  const history = [
    { id: 1, label: `Saved from Day ${Math.max(1, state.dayOfMonth - 3)}`, amount: Math.round(dailyAllowance * 0.4), date: '3 days ago' },
    { id: 2, label: `Saved from Day ${Math.max(1, state.dayOfMonth - 5)}`, amount: Math.round(dailyAllowance * 0.6), date: '5 days ago' },
    { id: 3, label: `Saved from Day ${Math.max(1, state.dayOfMonth - 8)}`, amount: Math.round(dailyAllowance * 0.2), date: '8 days ago' },
  ].filter((h) => h.amount > 0);

  const chartData = [
    { label: 'W1', amount: Math.round(dailyAllowance * 2.1) },
    { label: 'W2', amount: Math.round(dailyAllowance * 1.4) },
    { label: 'W3', amount: Math.round(dailyAllowance * 3.0) },
    { label: 'W4', amount: state.treatFund },
  ];

  const handleUseTreatFund = () => {
    const amount = Math.min(Number(useAmount), state.treatFund);
    if (!amount || amount <= 0) return;
    dispatch({ type: 'USE_TREAT_FUND', payload: amount });
    notify('success', `Used ${formatRupees(amount)} from your treat fund! 🎉`);
    setShowUseDialog(false);
    setUseAmount('');
  };

  return (
    <div className="rw-page pb-28 space-y-0">

      {/* ── COMPACT GREEN HERO CARD (not full page) ── */}
      <div className="px-4 md:px-6 pt-6">
        <div
          className="glass-green rounded-[24px] p-6 relative overflow-hidden"
          style={{ border: 'none' }}
        >
          {/* Decorative */}
          <div
            className="absolute right-4 bottom-2 text-[80px] select-none pointer-events-none"
            style={{ opacity: 0.14 }}
            aria-hidden="true"
          >🏦</div>

          <p className="rw-label mb-1" style={{ color: '#1BA672' }}>TREAT FUND</p>
          <p className="rw-display" style={{ fontSize: 'clamp(40px,8vw,60px)', color: '#1BA672' }}>
            {formatRupees(state.treatFund)}
          </p>
          <p className="text-sm mt-1" style={{ color: '#1BA672' }}>Saved from unused allowances</p>

          <div className="mt-4 flex gap-3">
            {state.treatFund > 0 && (
              <button
                onClick={() => setShowUseDialog(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full font-bold text-sm"
                style={{ background: '#1B1B1F', color: 'white' }}
              >
                <Gift size={15} strokeWidth={2.5} />
                Use treat fund
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 pt-5 space-y-4">

        {/* No treats yet */}
        {state.treatFund === 0 && (
          <div
            className="rounded-[24px] p-6 text-center"
            style={{ background: '#F6F6F8', border: '1.5px dashed #ECECF0' }}
          >
            <div className="text-4xl mb-2" aria-hidden="true">🏦</div>
            <p className="font-black" style={{ color: '#1B1B1F' }}>No treats yet</p>
            <p className="text-sm mt-1" style={{ color: '#9B9B9B' }}>
              Spend less than your daily allowance to start saving.
            </p>
          </div>
        )}

        {/* Savings chart */}
        <div className="glass-white p-5 space-y-3" style={{ border: 'none' }}>
          <p className="font-black" style={{ color: '#1B1B1F' }}>Savings history</p>
          {chartData.some((d) => d.amount > 0) ? (
            <MiniBarChart data={chartData} />
          ) : (
            <div className="flex flex-col items-center justify-center py-6 gap-2">
              <span className="text-3xl" aria-hidden="true">📊</span>
              <p className="text-sm font-semibold" style={{ color: '#9B9B9B' }}>Place your first order to see insights</p>
            </div>
          )}
          {history.length > 0 && history.map((item) => (
            <HistoryItem key={item.id} item={item} />
          ))}
        </div>

        {/* How it works — 3 icon cards */}
        <div>
          <p className="font-black mb-3" style={{ color: '#1B1B1F' }}>How treat fund works</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { emoji: '📅', title: 'Underspend',  text: 'Unused daily allowance goes here' },
              { emoji: '🎉', title: 'Treat yourself', text: 'Use it for a weekend splurge' },
              { emoji: '🔄', title: 'No expiry',    text: 'Carries over to next month' },
            ].map((item, i) => (
              <div
                key={i}
                className="glass-white p-3 flex flex-col items-center gap-2 text-center"
                  style={{ border: 'none' }}
              >
                <span className="text-2xl" aria-hidden="true">{item.emoji}</span>
                <p className="text-xs font-black" style={{ color: '#1B1B1F' }}>{item.title}</p>
                <p className="text-[11px]" style={{ color: '#9B9B9B' }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* This month overview */}
        <div className="glass-white p-5 space-y-2" style={{ border: 'none' }}>
          <p className="font-black mb-1" style={{ color: '#1B1B1F' }}>This month</p>
          {[
            ['Monthly budget', formatRupees(state.user.monthlyBudget), '#1B1B1F'],
            ['Spent so far',   formatRupees(state.spentSoFar),         '#E5484D'],
            ['Treat fund',     formatRupees(state.treatFund),           '#1BA672'],
            ['Total orders',   String(state.orders.length),             '#1B1B1F'],
          ].map(([label, value, color]) => (
            <div
              key={label}
              className="flex justify-between items-center py-2"
              style={{ borderBottom: '1px solid #ECECF0' }}
            >
              <span className="text-sm" style={{ color: '#9B9B9B' }}>{label}</span>
              <span className="rw-money text-sm font-bold" style={{ color }}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Use dialog ────────────────────────────────── */}
      {showUseDialog && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowUseDialog(false)}
            aria-hidden="true"
          />
          <div
            className="relative w-full max-w-[520px] p-6 space-y-4 rw-slideup"
            style={{ background: 'white', borderRadius: '28px 28px 0 0', boxShadow: '0 -8px 32px rgba(0,0,0,.12)' }}
            role="dialog" aria-modal="true" aria-label="Use treat fund"
          >
            <div className="w-10 h-1 rounded-full mx-auto" style={{ background: '#ECECF0' }} />
            <h3 className="rw-h3" style={{ color: '#1B1B1F' }}>Use treat fund</h3>
            <p className="text-sm" style={{ color: '#9B9B9B' }}>
              Available:{' '}
              <span className="font-bold" style={{ color: '#1BA672' }}>{formatRupees(state.treatFund)}</span>
            </p>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-xl" style={{ color: '#FF5200' }}>₹</span>
              <input
                type="number"
                value={useAmount}
                onChange={(e) => setUseAmount(e.target.value)}
                max={state.treatFund}
                placeholder="Amount"
                className="w-full pl-10 pr-4 py-4 rounded-[20px] text-2xl font-black focus:outline-none"
                style={{ border: '1.5px solid #ECECF0', color: '#1B1B1F', fontFamily: 'Plus Jakarta Sans' }}
                aria-label="Amount to use from treat fund"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowUseDialog(false)}
                className="rw-btn-outline flex-1 py-4"
                style={{ borderRadius: 20 }}
              >
                Cancel
              </button>
              <button
                onClick={handleUseTreatFund}
                disabled={!useAmount || Number(useAmount) > state.treatFund}
                className="rw-btn-brand flex-1 py-4"
                style={{ borderRadius: 20, opacity: (!useAmount || Number(useAmount) > state.treatFund) ? 0.4 : 1 }}
              >
                Use {useAmount ? formatRupees(Number(useAmount)) : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
