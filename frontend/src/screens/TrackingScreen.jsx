import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { trackOrder } from '../services/foodService.js';
import { formatRupees } from '../utils/budget.js';
import { CheckCircle, Package, ChefHat, Bike, Home } from 'lucide-react';

const STEPS = [
  { key: 'Placed',           label: 'Order placed',  Icon: Package,  desc: 'Your order is confirmed',         emoji: '📋' },
  { key: 'Preparing',        label: 'Preparing',     Icon: ChefHat,  desc: 'Restaurant is making your food',  emoji: '👨‍🍳' },
  { key: 'Out for delivery', label: 'On the way',    Icon: Bike,     desc: 'Delivery partner heading to you', emoji: '🛵' },
  { key: 'Delivered',        label: 'Delivered',     Icon: Home,     desc: 'Enjoy your meal! 🎉',             emoji: '🏠' },
];

function getStepIndex(status) {
  return STEPS.findIndex((s) => s.key === status);
}

export function TrackingScreen() {
  const { state, dispatch, navigate, notify } = useApp();
  const order = state.activeOrder;
  const [currentStatus, setCurrentStatus] = useState(order?.status || 'Placed');
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!order || currentStatus === 'Delivered') return;
    const interval = setInterval(async () => {
      try {
        const updated = await trackOrder(order.id);
        if (updated.status !== currentStatus) {
          setCurrentStatus(updated.status);
          dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { id: order.id, status: updated.status } });
          if (updated.status === 'Delivered') {
            notify('success', 'Order delivered! Budget updated. 🎉');
            clearInterval(interval);
          }
        }
      } catch {}
      setElapsed((e) => e + 5);
    }, 5000);
    return () => clearInterval(interval);
  }, [order, currentStatus, dispatch, notify]);

  /* ── No order empty state ──────────────────────────── */
  if (!order) {
    return (
      <div className="rw-page pb-24 px-4 pt-16 text-center rw-fadeup">
        <div className="text-6xl mb-4" aria-hidden="true">📦</div>
        <h2 className="rw-h2" style={{ color: '#1B1B1F' }}>No active order</h2>
        <p className="text-sm mt-2 mb-6" style={{ color: '#9B9B9B' }}>Place an order from the Meal Planner</p>
        <button onClick={() => navigate('planner')} className="rw-btn-brand">
          Open Planner
        </button>
      </div>
    );
  }

  const stepIdx    = getStepIndex(currentStatus);
  const isDelivered = currentStatus === 'Delivered';
  const currentStep = STEPS[stepIdx] || STEPS[0];
  const etaMins    = isDelivered ? 0 : Math.max(5, 30 - elapsed);

  return (
    <div className="rw-page pb-28 rw-fadeup">

      {/* ── ETA HERO ─────────────────────────────────── */}
      <div className="px-4 md:px-6 pt-6">
        <div
          className={`rounded-[24px] p-6 relative overflow-hidden ${isDelivered ? 'glass-green' : 'glass-orange'}`}
          style={{ border: 'none' }}
        >
          <div
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[80px] select-none pointer-events-none"
            aria-hidden="true"
            style={{ opacity: 0.14 }}
          >
            {currentStep.emoji}
          </div>

          <p
            className="text-sm font-semibold"
            style={{ color: isDelivered ? '#1BA672' : '#FF5200' }}
          >
            {isDelivered ? 'All done!' : 'Live tracking'}
          </p>

          {!isDelivered && (
            <div className="mt-2 flex items-baseline gap-2" aria-label={`${etaMins} minutes remaining`}>
              <span className="rw-money" style={{ fontSize: 64, color: '#1B1B1F', lineHeight: 1 }}>
                {etaMins}
              </span>
              <span className="font-bold text-2xl" style={{ color: '#6B6B76' }}>min</span>
            </div>
          )}

          <h1 className="rw-h2 mt-1" style={{ color: '#1B1B1F' }}>{currentStatus}</h1>
          <p className="text-sm mt-0.5" style={{ color: '#9B9B9B' }}>Order #{order.id}</p>
        </div>
      </div>

      <div className="px-4 md:px-6 pt-5 space-y-4">

        {/* Order summary */}
        <div
          className="rw-card p-4 flex items-center gap-3"
        >
          <span className="text-3xl" aria-hidden="true">{order.emoji || '🍛'}</span>
          <div className="flex-1 min-w-0">
            <p className="font-black text-sm truncate" style={{ color: '#1B1B1F' }}>
              {order.items?.[0]?.name}
              {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}
            </p>
            <p className="text-xs mt-0.5" style={{ color: '#9B9B9B' }}>{order.id}</p>
          </div>
          <span className="rw-money text-base font-black shrink-0" style={{ color: '#1B1B1F' }}>
            {formatRupees(order.total)}
          </span>
        </div>

        {/* Animated stepper */}
        <div className="rw-card p-5 space-y-1" role="list" aria-label="Order status steps">
          {STEPS.map((step, i) => {
            const done   = i < stepIdx;
            const active = i === stepIdx;
            const Icon   = step.icon || step.Icon;

            return (
              <div key={step.key} role="listitem">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300"
                      style={{
                        background: done ? '#1BA672' : active ? '#FF5200' : '#F6F6F8',
                        boxShadow: active ? '0 0 0 4px rgba(255,82,0,.15)' : 'none',
                      }}
                      aria-label={done ? `${step.label} completed` : active ? `${step.label} in progress` : step.label}
                    >
                      {done ? (
                        <CheckCircle size={18} className="text-white" strokeWidth={2.5} />
                      ) : (
                        <Icon size={16} strokeWidth={2.5} style={{ color: active ? 'white' : '#9B9B9B' }} />
                      )}
                    </div>
                    {i < STEPS.length - 1 && (
                      <div
                        className="w-0.5 h-9 mt-1 transition-all duration-500"
                        style={{ background: done ? '#1BA672' : '#ECECF0' }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="pb-5 pt-1">
                    <p
                      className="font-bold text-sm"
                      style={{
                        color: active ? '#FF5200' : done ? '#1BA672' : '#9B9B9B',
                      }}
                    >
                      {step.label}
                    </p>
                    {(active || done) && (
                      <p className="text-xs mt-0.5" style={{ color: '#9B9B9B' }}>{step.desc}</p>
                    )}
                    {active && !isDelivered && (
                      <div className="flex gap-1 mt-1.5" aria-hidden="true">
                        {[0, 1, 2].map((j) => (
                          <div
                            key={j}
                            className="w-2 h-2 rounded-full"
                            style={{ background: '#FF5200', animation: `rw-pulse 1s ${j * 0.2}s ease-in-out infinite` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Budget impact */}
        <div
          className="rounded-[20px] px-5 py-4"
          style={{ background: '#FFF1EA', border: '1px solid rgba(255,82,0,.18)' }}
        >
          <p className="text-sm font-black" style={{ color: '#1B1B1F' }}>Budget impact</p>
          <p className="text-sm mt-1" style={{ color: '#FF5200' }}>
            {formatRupees(order.total)} deducted from today's allowance
          </p>
        </div>

        {isDelivered && (
          <button
            onClick={() => navigate('home')}
            className="rw-btn-brand w-full py-4"
            style={{ borderRadius: 24, fontSize: 15 }}
          >
            Back to Home 🏠
          </button>
        )}

        {!isDelivered && (
          <p className="text-center text-xs" style={{ color: '#9B9B9B' }}>
            Status refreshes every 5 seconds in demo mode
          </p>
        )}
      </div>
    </div>
  );
}
