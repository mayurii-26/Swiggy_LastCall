import { useState } from 'react';
import { AlertTriangle, ShoppingBasket, Utensils, AlertCircle, ChevronLeft } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees, generateRescuePlan } from '../utils/budget.js';
import { RESCUE_BASKET, MOCK_DISHES } from '../data/mock.js';
import { placeInstamartOrder } from '../services/instamartService.js';
import { placeFoodOrder } from '../services/foodService.js';

/* ─── Borrow warning modal ───────────────────────────────── */
function WarningDialog({ onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} aria-hidden="true" />
      <div
        className="relative rw-card p-6 w-full max-w-sm space-y-4 rw-fadeup"
        role="dialog" aria-modal="true" aria-label="Borrow from next month"
      >
        <div className="text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3"
            style={{ background: '#FFF1D6' }}
          >
            <AlertCircle size={28} style={{ color: '#F5A524' }} strokeWidth={2.5} />
          </div>
          <h3 className="rw-h3" style={{ color: '#1B1B1F' }}>Borrow from next month?</h3>
        </div>
        <p className="text-sm text-center" style={{ color: '#6B6B76' }}>
          ₹100 will be added to your budget now, but next month's budget will start ₹100 lower. Use this only if you really need it.
        </p>
        <div className="rounded-[16px] px-4 py-3" style={{ background: '#FFF1D6' }}>
          <p className="text-xs font-bold" style={{ color: '#9A5F00' }}>
            ⚠️ This will reduce your next month's daily allowance slightly.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="rw-btn-outline flex-1 py-3.5"
            style={{ borderRadius: 20 }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3.5 rounded-[20px] font-bold text-white transition-all"
            style={{ background: '#F5A524', fontSize: 14 }}
          >
            Borrow ₹100
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── MAIN ─────────────────────────────────────────────── */
export function RescueScreen() {
  const { state, dispatch, navigate, notify, remaining, daysLeft } = useApp();
  const [loading, setLoading] = useState(false);
  const [planAccepted, setPlanAccepted] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  const { dailyCap, groceryBudget, mealBudget } = generateRescuePlan(remaining, daysLeft);

  const cheapMeals = MOCK_DISHES
    .filter((d) => d.price <= mealBudget / 2)
    .slice(0, 2);

  let runningTotal = 0;
  const groceryItems = RESCUE_BASKET.filter((item) => {
    if (runningTotal + item.price <= groceryBudget) {
      runningTotal += item.price;
      return true;
    }
    return false;
  });
  const groceryTotal = groceryItems.reduce((s, i) => s + i.price, 0);
  const mealsTotal   = cheapMeals.reduce((s, m) => s + m.price, 0);

  const handleAcceptPlan = async () => {
    setLoading(true);
    try {
      if (groceryItems.length) {
        const imCart  = groceryItems.map((i) => ({ ...i, quantity: 1 }));
        const imOrder = await placeInstamartOrder(imCart);
        dispatch({ type: 'PLACE_ORDER', payload: { ...imOrder, emoji: '🛒' } });
      }
      if (cheapMeals.length) {
        const foodCart  = [{ ...cheapMeals[0], quantity: 1 }];
        const foodOrder = await placeFoodOrder(foodCart);
        dispatch({ type: 'PLACE_ORDER', payload: { ...foodOrder, emoji: cheapMeals[0].emoji } });
      }
      setPlanAccepted(true);
      notify('success', 'Rescue plan accepted! Orders placed. 💪');
    } catch {
      notify('error', 'Could not place orders. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBorrow = () => {
    dispatch({ type: 'BORROW_NEXT_MONTH' });
    setShowWarning(false);
    notify('info', '₹100 added to this month. Next month starts ₹100 lower.');
  };

  /* ── SUCCESS STATE ───────────────────────────────────── */
  if (planAccepted) {
    return (
      <div className="rw-page pb-24 px-4 pt-16 text-center space-y-5 rw-fadeup">
        <div className="text-7xl" aria-hidden="true">💪</div>
        <h2 className="rw-h1" style={{ color: '#1B1B1F' }}>Plan activated!</h2>
        <p style={{ color: '#6B6B76' }}>Groceries and a meal have been ordered. You've got this!</p>
        <div
          className="glass-green rounded-[24px] p-5 text-left space-y-2"
          style={{ border: 'none' }}
        >
          <p className="font-black" style={{ color: '#1B1B1F' }}>Your daily target</p>
          <p className="rw-money text-4xl" style={{ color: '#1BA672' }}>
            {formatRupees(dailyCap)}<span className="text-xl opacity-70"> / day</span>
          </p>
          <p className="text-sm" style={{ color: '#1BA672' }}>
            {daysLeft} days × {formatRupees(dailyCap)} = {formatRupees(remaining)} total
          </p>
        </div>
        <button
          onClick={() => navigate('home')}
          className="rw-btn-brand w-full py-4"
          style={{ borderRadius: 24 }}
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="rw-page pb-28">

      {/* ── AMBER HEADER CARD ────────────────────────── */}
      <div className="px-4 md:px-6 pt-6">
        <div
          className="glass-amber rounded-[24px] p-6 relative overflow-hidden"
          style={{ border: 'none' }}
        >
          <div aria-hidden="true"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[90px] select-none pointer-events-none"
            style={{ opacity: 0.14 }}
          >🚨</div>

          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} style={{ color: '#9A5F00' }} strokeWidth={2.5} />
            <p className="text-sm font-bold" style={{ color: '#9A5F00' }}>Month-End Rescue Plan</p>
          </div>

          <h1 className="rw-h1" style={{ color: '#1B1B1F' }}>
            No problem —<br />here's a plan
          </h1>
          <p className="text-sm mt-2" style={{ color: '#9A5F00' }}>
            We've sorted the next {daysLeft} days for you.
          </p>

          {/* Big numbers */}
          <div className="mt-5 inline-flex items-baseline gap-2">
            <span className="rw-money text-[48px]" style={{ color: '#1B1B1F' }}>{formatRupees(dailyCap)}</span>
            <span className="font-bold" style={{ color: '#9A5F00', fontSize: 18 }}>per day for {daysLeft} days</span>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 pt-5 space-y-4">

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Money left', value: formatRupees(remaining), color: '#E5484D', bg: '#FDE7E8' },
            { label: 'Days left',  value: `${daysLeft}d`,          color: '#FF5200', bg: '#FFF1EA' },
            { label: 'Daily cap',  value: formatRupees(dailyCap),   color: '#1BA672', bg: '#DFF6EA' },
          ].map(({ label, value, color, bg }) => (
            <div
              key={label}
              className="rounded-[20px] p-3 text-center"
              style={{ background: bg }}
            >
              <p className="rw-label" style={{ color, fontSize: 9 }}>{label}</p>
              <p className="rw-money text-lg mt-1" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Timeline / plan cards */}
        <div className="space-y-3">

          {/* Day 1 — Groceries */}
          <div className="rw-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#DFF6EA' }}>
                <ShoppingBasket size={15} style={{ color: '#1BA672' }} strokeWidth={2.5} />
              </div>
              <span className="font-black" style={{ color: '#1B1B1F' }}>Stock up (60% of budget)</span>
              <span className="ml-auto font-black" style={{ color: '#1BA672' }}>{formatRupees(groceryTotal)}</span>
            </div>
            <div className="space-y-2">
              {groceryItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 py-1.5"
                  style={{ borderBottom: '1px solid #ECECF0' }}
                >
                  <span className="text-xl" aria-hidden="true">{item.emoji}</span>
                  <span className="flex-1 text-sm font-semibold" style={{ color: '#1B1B1F' }}>{item.name}</span>
                  <span className="text-sm font-bold" style={{ color: '#9B9B9B' }}>{formatRupees(item.price)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Day 1 — Meals */}
          {cheapMeals.length > 0 && (
            <div className="rw-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#FFF1EA' }}>
                  <Utensils size={15} style={{ color: '#FF5200' }} strokeWidth={2.5} />
                </div>
                <span className="font-black" style={{ color: '#1B1B1F' }}>Hot meals (40% of budget)</span>
                <span className="ml-auto font-black" style={{ color: '#FF5200' }}>{formatRupees(mealsTotal)}</span>
              </div>
              <div className="space-y-2">
                {cheapMeals.map((meal) => (
                  <div
                    key={meal.id}
                    className="flex items-center gap-2.5 py-1.5"
                    style={{ borderBottom: '1px solid #ECECF0' }}
                  >
                    <span className="text-xl" aria-hidden="true">{meal.emoji}</span>
                    <span className="flex-1 text-sm font-semibold" style={{ color: '#1B1B1F' }}>{meal.name}</span>
                    <span className="text-sm font-bold" style={{ color: '#9B9B9B' }}>{formatRupees(meal.price)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Daily cap ring */}
        <div
          className="rounded-[20px] px-5 py-4 flex items-center justify-between"
          style={{ background: '#F6F6F8', border: '1px solid #ECECF0' }}
        >
          <div>
            <p className="rw-label" style={{ color: '#9B9B9B' }}>PLAN TOTAL</p>
            <p className="rw-money text-xl mt-1" style={{ color: '#1B1B1F' }}>{formatRupees(groceryTotal + mealsTotal)}</p>
          </div>
          <div className="text-right">
            <p className="rw-label" style={{ color: '#9B9B9B' }}>DAILY BUDGET</p>
            <p className="rw-money text-xl mt-1" style={{ color: '#FF5200' }}>{formatRupees(dailyCap)}/day</p>
          </div>
        </div>

        {/* Accept CTA — black pill */}
        <button
          onClick={handleAcceptPlan}
          disabled={loading}
          className="rw-btn-black w-full py-4"
          style={{ borderRadius: 24, fontSize: 15, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? 'Placing orders…' : 'Accept plan & order now 💪'}
        </button>

        {/* Borrow option */}
        <button
          onClick={() => setShowWarning(true)}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full font-bold text-sm"
          style={{ color: '#9A5F00', border: '1.5px solid #F5A524', background: '#FFF1D6' }}
        >
          <AlertCircle size={15} strokeWidth={2.5} />
          Borrow ₹100 from next month
        </button>

        <button
          onClick={() => navigate('home')}
          className="w-full text-sm font-semibold py-2"
          style={{ color: '#9B9B9B' }}
        >
          Not now — I'll manage
        </button>
      </div>

      {showWarning && (
        <WarningDialog onConfirm={handleBorrow} onCancel={() => setShowWarning(false)} />
      )}
    </div>
  );
}
