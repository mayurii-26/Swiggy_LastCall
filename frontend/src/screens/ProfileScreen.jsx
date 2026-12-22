import { useState, useEffect } from 'react';
import { Settings, BarChart2, Edit3, Save, Wifi, WifiOff, ExternalLink, CheckCircle, Loader, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees, generateWeeklyData } from '../utils/budget.js';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';
import { getAuthStatus, openOAuthWindow } from '../services/api.js';

/* ─── Weekly insights chart ──────────────────────────────── */
function WeeklyInsights() {
  const { state, dailyAllowance } = useApp();
  const data = generateWeeklyData(state.user.monthlyBudget, state.spentSoFar, state.dayOfMonth, state.daysInMonth);

  const spent = data.filter((d) => d.spent !== null);
  const savedThisWeek = spent.reduce((s, d) => s + Math.max(0, d.allowance - (d.spent || 0)), 0);
  const weekendSpend = data
    .filter((d, i) => (i === 5 || i === 6) && d.spent)
    .reduce((s, d) => s + (d.spent || 0), 0);

  const hasData = spent.length > 0;

  return (
    <div className="glass-white p-5 space-y-4" style={{ border: "none" }}>
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#FFF1EA' }}>
          <BarChart2 size={16} style={{ color: '#FF5200' }} strokeWidth={2.5} />
        </div>
        <span className="font-black" style={{ color: '#1B1B1F' }}>Weekly Insights</span>
      </div>

      {hasData ? (
        <>
          <div style={{ height: 160 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F4" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9B9B9B', fontFamily: 'Plus Jakarta Sans' }} />
                <YAxis tick={{ fontSize: 10, fill: '#9B9B9B', fontFamily: 'Plus Jakarta Sans' }} />
                <Tooltip
                  formatter={(v, name) => [v ? `₹${v}` : '—', name === 'spent' ? 'Spent' : 'Allowance']}
                  contentStyle={{ borderRadius: 16, border: '1px solid #ECECF0', fontSize: 12, fontFamily: 'Plus Jakarta Sans' }}
                />
                <ReferenceLine y={dailyAllowance} stroke="#FF5200" strokeDasharray="4 2" />
                <Bar dataKey="spent" radius={[8, 8, 0, 0]} name="spent">
                  {data.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.spent === null ? '#F0F0F4' : entry.spent > entry.allowance ? '#FF5200' : '#1BA672'}
                      opacity={entry.spent === null ? 0.4 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap gap-2">
            {savedThisWeek > 0 && (
              <span className="rw-pill-success text-xs">✅ Saved {formatRupees(savedThisWeek)} this week</span>
            )}
            {weekendSpend > 0 && (
              <span className="rw-pill-brand text-xs">📊 {formatRupees(weekendSpend)} on weekends</span>
            )}
            <span className="rw-pill-warning text-xs">🎯 {formatRupees(dailyAllowance)}/day allowance</span>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <span className="text-4xl" aria-hidden="true">📊</span>
          <p className="font-black" style={{ color: '#1B1B1F' }}>No data yet</p>
          <p className="text-sm" style={{ color: '#9B9B9B' }}>Place your first order to see weekly insights</p>
        </div>
      )}
    </div>
  );
}

/* ─── Swiggy connect ─────────────────────────────────────── */
function SwiggyConnect() {
  const { notify } = useApp();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  const checkStatus = async () => {
    setChecking(true);
    try { const s = await getAuthStatus(); setStatus(s); }
    catch { setStatus({ connected: false }); }
    finally { setChecking(false); }
  };

  useEffect(() => { checkStatus(); }, []);

  const handleConnect = () => {
    setLoading(true);
    openOAuthWindow(() => {
      setLoading(false);
      checkStatus();
      notify('success', 'Connected to Swiggy! Live data is now active.');
    });
  };

  return (
    <div className="glass-white p-5 space-y-3" style={{ border: "none" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {checking
            ? <Loader size={16} style={{ color: '#9B9B9B' }} className="rw-spin" />
            : status?.connected
              ? <Wifi size={16} style={{ color: '#1BA672' }} />
              : <WifiOff size={16} style={{ color: '#9B9B9B' }} />
          }
          <span className="font-black" style={{ color: '#1B1B1F' }}>Swiggy Account</span>
        </div>
        <span
          className="text-xs font-bold px-2.5 py-1 rounded-full"
          style={status?.connected ? { background: '#DFF6EA', color: '#1BA672' } : { background: '#F6F6F8', color: '#9B9B9B' }}
        >
          {checking ? 'Checking…' : status?.connected ? 'Live ✓' : 'Mock only'}
        </span>
      </div>

      <div className="flex gap-3">
        {['🍛 Food', '🛒 Instamart', '🍽️ Dineout'].map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: checking ? '#ECECF0' : status?.connected ? '#1BA672' : '#ECECF0' }}
            />
            <span className="text-xs" style={{ color: '#6B6B76' }}>{s}</span>
          </div>
        ))}
      </div>

      {status?.connected ? (
        <div className="flex items-start gap-2 rounded-[16px] px-3 py-2.5" style={{ background: '#DFF6EA' }}>
          <CheckCircle size={14} style={{ color: '#1BA672', marginTop: 2 }} />
          <p className="text-xs font-semibold" style={{ color: '#1BA672' }}>
            Connected — live restaurant and grocery data active.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs" style={{ color: '#6B6B76' }}>
            Connect your Swiggy account to see real restaurants and prices.
          </p>
          <button
            onClick={handleConnect}
            disabled={loading || checking}
            className="rw-btn-brand w-full py-3"
            style={{ borderRadius: 20, opacity: loading ? 0.6 : 1 }}
          >
            {loading
              ? <><Loader size={16} className="rw-spin" /> Opening Swiggy login…</>
              : <><ExternalLink size={16} /> Connect Swiggy account</>
            }
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── MAIN ─────────────────────────────────────────────── */
export function ProfileScreen() {
  const { state, dispatch, notify } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(state.user.name);
  const [budget, setBudget] = useState(state.user.monthlyBudget);
  const [foodPref, setFoodPref] = useState(state.user.foodPref);

  const saveSettings = () => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: { name, monthlyBudget: Number(budget), foodPref } });
    setEditing(false);
    notify('success', 'Settings saved!');
  };

  const handleReset = () => {
    if (window.confirm('Reset all demo data? This cannot be undone.')) {
      dispatch({ type: 'RESET' });
    }
  };

  const initials = state.user.name[0]?.toUpperCase();

  return (
    <div className="rw-page pb-28 space-y-0">

      {/* ── WHITE HEADER CARD ───────────────────────── */}
      <div className="px-4 md:px-6 pt-6">
        <div className="glass-white p-5 flex items-center gap-4" style={{ border: 'none' }}>
          {/* Avatar */}
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black shrink-0"
            style={{ background: '#FF5200', color: 'white' }}
            aria-label={`Avatar for ${state.user.name}`}
          >
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="rw-h3" style={{ color: '#1B1B1F' }}>{state.user.name}</h1>
            <p className="text-sm mt-0.5" style={{ color: '#6B6B76' }}>
              {formatRupees(state.user.monthlyBudget)}/month
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="rw-pill-brand text-xs">
                {state.user.foodPref === 'both' ? '😋 Flexible' : state.user.foodPref === 'veg' ? '🥗 Veg' : '🍗 Non-veg'}
              </span>
              <span className="rw-pill-success text-xs">✈️ Runway v3</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 pt-5 space-y-4">

        {/* Weekly chart */}
        <WeeklyInsights />

        {/* Settings card */}
        <div className="glass-white p-5 space-y-4" style={{ border: "none" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#FFF1EA' }}>
                <Settings size={15} style={{ color: '#FF5200' }} strokeWidth={2.5} />
              </div>
              <span className="font-black" style={{ color: '#1B1B1F' }}>Settings</span>
            </div>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1 text-sm font-bold"
                style={{ color: '#FF5200' }}
              >
                <Edit3 size={14} strokeWidth={2.5} /> Edit
              </button>
            ) : (
              <button
                onClick={saveSettings}
                className="flex items-center gap-1 text-sm font-bold"
                style={{ color: '#1BA672' }}
              >
                <Save size={14} strokeWidth={2.5} /> Save
              </button>
            )}
          </div>

          {editing ? (
            <div className="space-y-3">
              <div>
                <label className="rw-label block mb-1.5" style={{ color: '#9B9B9B' }}>NAME</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rw-input"
                  aria-label="Your name"
                />
              </div>
              <div>
                <label className="rw-label block mb-1.5" style={{ color: '#9B9B9B' }}>MONTHLY BUDGET</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black" style={{ color: '#FF5200' }}>₹</span>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="rw-input pl-9"
                    aria-label="Monthly budget in rupees"
                  />
                </div>
              </div>
              <div>
                <label className="rw-label block mb-1.5" style={{ color: '#9B9B9B' }}>FOOD PREFERENCE</label>
                <div className="flex gap-2">
                  {[
                    { id: 'veg', label: '🥗 Veg' },
                    { id: 'nonveg', label: '🍗 Non-veg' },
                    { id: 'both', label: '😋 Both' },
                  ].map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setFoodPref(id)}
                      className="flex-1 py-2.5 rounded-full text-xs font-bold transition-all"
                      style={{
                        background: foodPref === id ? '#FF5200' : 'white',
                        color: foodPref === id ? 'white' : '#6B6B76',
                        border: foodPref === id ? '2px solid #FF5200' : '2px solid #ECECF0',
                      }}
                      aria-pressed={foodPref === id}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-0">
              {[
                { label: 'Name',             value: state.user.name },
                { label: 'Monthly budget',   value: formatRupees(state.user.monthlyBudget) },
                { label: 'Food preference',  value: state.user.foodPref === 'both' ? '😋 Flexible' : state.user.foodPref === 'veg' ? '🥗 Veg' : '🍗 Non-veg' },
                { label: 'Total orders',     value: String(state.orders.length) },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex justify-between items-center py-3"
                  style={{ borderBottom: '1px solid #ECECF0' }}
                >
                  <span className="text-sm" style={{ color: '#9B9B9B' }}>{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold" style={{ color: '#1B1B1F' }}>{value}</span>
                    <ChevronRight size={14} style={{ color: '#ECECF0' }} strokeWidth={2} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* About */}
        <div className="glass-white p-5 space-y-2" style={{ border: "none" }}>
          <p className="font-black" style={{ color: '#1B1B1F' }}>About Runway ✈️</p>
          <p className="text-sm" style={{ color: '#6B6B76' }}>
            Runway is your AI food budget copilot — built for students to make it to the end of the month without going hungry.
          </p>
          <p className="rw-label mt-1" style={{ color: '#9B9B9B' }}>v3.0 · Food · Instamart · Dineout</p>
        </div>

        {/* Swiggy connect */}
        <SwiggyConnect />

        {/* Reset */}
        <button
          onClick={handleReset}
          className="w-full text-sm font-bold py-3.5 rounded-full"
          style={{ color: '#E5484D', border: '1.5px solid #FDE7E8', background: 'white' }}
        >
          Reset demo data
        </button>
      </div>
    </div>
  );
}
