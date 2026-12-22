import { X, ShoppingBag, Trash2, Plus, Minus } from 'lucide-react';
import { formatRupees } from '../utils/budget.js';
import { VegMark } from './ui/VegMark.jsx';

export function CartSheet({ cart, onClose, onPlaceOrder, onRemoveItem, onQuantityChange, loading, type = 'food' }) {
  const total = cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);

  if (!cart.length) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center">
        <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
        <div
          className="relative w-full max-w-[520px] p-8 text-center rw-slideup"
          style={{ background: 'white', borderRadius: '28px 28px 0 0', boxShadow: '0 -8px 32px rgba(0,0,0,.12)' }}
          role="dialog" aria-modal="true" aria-label="Cart"
        >
          <div className="w-10 h-1 rounded-full mx-auto mb-6" style={{ background: '#ECECF0' }} />
          <ShoppingBag size={40} style={{ color: '#ECECF0' }} className="mx-auto mb-3" aria-hidden="true" />
          <p style={{ color: '#9B9B9B' }}>Your cart is empty</p>
          <button onClick={onClose} className="mt-4 font-bold text-sm" style={{ color: '#FF5200' }}>
            Browse items
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-[520px] max-h-[82vh] flex flex-col rw-slideup"
        style={{ background: 'white', borderRadius: '28px 28px 0 0', boxShadow: '0 -8px 40px rgba(0,0,0,.14)' }}
        role="dialog" aria-modal="true" aria-label="Cart"
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: '#ECECF0' }} aria-hidden="true" />
        </div>

        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: '1px solid #ECECF0' }}
        >
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} style={{ color: '#FF5200' }} strokeWidth={2.5} aria-hidden="true" />
            <span className="font-black" style={{ color: '#1B1B1F' }}>
              {type === 'food' ? 'Your cart' : type === 'instamart' ? 'Grocery basket' : 'Order summary'}
            </span>
            <span className="text-sm" style={{ color: '#9B9B9B' }}>
              · {cart.length} item{cart.length !== 1 ? 's' : ''}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-all"
            style={{ background: '#F6F6F8' }}
            aria-label="Close cart"
          >
            <X size={14} style={{ color: '#6B6B76' }} strokeWidth={2.5} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <VegMark veg={item.veg !== false} />
              <span className="text-2xl shrink-0" aria-hidden="true">{item.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: '#1B1B1F' }}>{item.name}</p>
                {item.restaurant && (
                  <p className="text-xs" style={{ color: '#9B9B9B' }}>{item.restaurant}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onQuantityChange && (
                  <div
                    className="flex items-center gap-2 px-2 py-1 rounded-full"
                    style={{ border: '1.5px solid #1BA672' }}
                    role="group" aria-label={`Quantity for ${item.name}`}
                  >
                    <button
                      onClick={() => onQuantityChange(item.id, (item.quantity || 1) - 1)}
                      style={{ color: '#1BA672' }}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={12} strokeWidth={2.5} />
                    </button>
                    <span
                      className="text-sm font-bold w-4 text-center tabular-nums"
                      style={{ color: '#1BA672' }}
                      aria-label={`${item.quantity || 1} items`}
                    >
                      {item.quantity || 1}
                    </span>
                    <button
                      onClick={() => onQuantityChange(item.id, (item.quantity || 1) + 1)}
                      style={{ color: '#1BA672' }}
                      aria-label="Increase quantity"
                    >
                      <Plus size={12} strokeWidth={2.5} />
                    </button>
                  </div>
                )}
                <span
                  className="text-sm font-black min-w-[48px] text-right tabular-nums"
                  style={{ color: '#1B1B1F' }}
                >
                  {formatRupees(item.price * (item.quantity || 1))}
                </span>
                {onRemoveItem && (
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="p-1 rounded-lg transition-all"
                    style={{ color: '#9B9B9B' }}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={13} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 space-y-3" style={{ borderTop: '1px solid #ECECF0' }}>
          {/* Budget saver note */}
          <div
            className="flex items-center gap-2 rounded-[12px] px-3 py-2"
            style={{ background: '#DFF6EA' }}
          >
            <span className="text-sm" aria-hidden="true">🎟️</span>
            <span className="text-xs font-bold" style={{ color: '#1BA672' }}>
              Runway budget saver applied — staying within daily allowance
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold" style={{ color: '#9B9B9B' }}>Total</span>
            <span className="rw-money text-2xl" style={{ color: '#1B1B1F' }}>
              {formatRupees(total)}
            </span>
          </div>

          <button
            onClick={() => onPlaceOrder(cart)}
            disabled={loading}
            className="rw-btn-brand w-full py-4 text-base"
            style={{ borderRadius: 24, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Placing order…' : `Place order · ${formatRupees(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
