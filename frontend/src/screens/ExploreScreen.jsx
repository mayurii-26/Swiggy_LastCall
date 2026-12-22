import { useState } from 'react';
import { Search, ShoppingCart, ChevronLeft, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { searchInstamart, addToInstamartCart, removeFromInstamartCart, placeInstamartOrder } from '../services/instamartService.js';
import { searchDineout } from '../services/dineoutService.js';
import { formatRupees } from '../utils/budget.js';
import { CartSheet } from '../components/CartSheet.jsx';
import { RESCUE_BASKET, MOCK_FRIENDS } from '../data/mock.js';

const TABS = [
  { id: 'instamart', label: 'Groceries', emoji: '🛒' },
  { id: 'dineout',   label: 'Eat Out',   emoji: '🍽️' },
];

const FILTER_CHIPS = ['Under ₹150', 'Veg', 'Rating 4+', 'Nearest'];

/* ─── Skeletons ──────────────────────────────────────────── */
function GrocerySkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {[1,2,3,4,5,6].map((i) => (
        <div key={i} className="rounded-[20px] overflow-hidden" style={{ background: 'white', border: '1px solid #ECECF0' }}>
          <div className="rw-skeleton h-24" />
          <div className="p-3 space-y-2">
            <div className="rw-skeleton h-3 w-3/4" />
            <div className="rw-skeleton h-3 w-1/2" />
            <div className="flex justify-between items-center">
              <div className="rw-skeleton h-5 w-14" />
              <div className="rw-skeleton h-8 w-10 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RestaurantSkeleton() {
  return (
    <div className="space-y-3">
      {[1,2,3].map((i) => (
        <div key={i} className="rounded-[24px] overflow-hidden" style={{ background: 'white', border: '1px solid #ECECF0' }}>
          <div className="rw-skeleton h-32" />
          <div className="p-4 space-y-2">
            <div className="rw-skeleton h-4 w-2/3" />
            <div className="rw-skeleton h-3 w-1/2" />
            <div className="rw-skeleton h-8 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Instamart tab ──────────────────────────────────────── */
function InstamartTab() {
  const { notify, dispatch } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [addedIds, setAddedIds] = useState(new Set());
  const [searched, setSearched] = useState(false);

  const doSearch = async (q) => {
    setLoading(true); setSearched(true);
    try { const res = await searchInstamart({ query: q || '' }); setItems(res); }
    finally { setLoading(false); }
  };

  const addBasket = async () => {
    let updated = cart;
    for (const item of RESCUE_BASKET) updated = await addToInstamartCart(item);
    setCart(updated);
    setAddedIds(new Set(RESCUE_BASKET.map((i) => i.id)));
    notify('success', 'Essentials basket added!');
    setCartOpen(true);
  };

  const handleAdd = async (item) => {
    const updated = await addToInstamartCart(item);
    setCart(updated);
    setAddedIds((prev) => new Set([...prev, item.id]));
  };

  const handleRemove = async (id) => {
    const updated = await removeFromInstamartCart(id);
    setCart(updated);
    setAddedIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  };

  const handleOrder = async (cartItems) => {
    setOrderLoading(true);
    try {
      const order = await placeInstamartOrder(cartItems);
      dispatch({ type: 'PLACE_ORDER', payload: { ...order, emoji: '🛒' } });
      setCart([]); setAddedIds(new Set()); setCartOpen(false);
      notify('success', `Grocery order placed! Order ID: ${order.id}`);
    } catch { notify('error', 'Could not place order.'); }
    finally { setOrderLoading(false); }
  };

  const cartTotal = cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
  const basketTotal = RESCUE_BASKET.reduce((s, i) => s + i.price, 0);

  return (
    <div className="space-y-4">

      {/* Smart basket */}
      <div
        className="rounded-[20px] p-4 rw-fadeup"
        style={{ background: '#DFF6EA', border: '1.5px solid #1BA672' }}
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg" aria-hidden="true">💡</span>
          <span className="font-black text-sm" style={{ color: '#1B1B1F' }}>Smart Essentials Basket</span>
          <span
            className="ml-auto text-xs font-bold px-2.5 py-1 rounded-full"
            style={{ background: 'white', color: '#1BA672' }}
          >
            Saves money
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {RESCUE_BASKET.map((item) => (
            <span
              key={item.id}
              className="text-xs font-semibold px-2.5 py-1 rounded-full"
              style={{ background: 'rgba(255,255,255,0.7)', color: '#1B1B1F' }}
            >
              {item.emoji} {item.name}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-black" style={{ color: '#1B1B1F' }}>
            Total: <span style={{ color: '#1BA672' }}>{formatRupees(basketTotal)}</span>
          </span>
          <button onClick={addBasket} className="rw-btn-black text-sm py-2 px-4">
            Add basket
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="flex gap-2">
        <div
          className="flex-1 flex items-center gap-2 px-4 py-2.5 rounded-full"
          style={{ background: 'white', border: '1px solid #ECECF0' }}
        >
          <Search size={15} strokeWidth={2.5} style={{ color: '#9B9B9B' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doSearch(query)}
            placeholder="Search groceries…"
            className="flex-1 text-sm font-medium bg-transparent focus:outline-none"
            style={{ color: '#1B1B1F' }}
            aria-label="Search groceries"
          />
        </div>
        <button onClick={() => doSearch(query)} className="rw-btn-brand px-5 py-2 text-sm">
          Go
        </button>
      </div>

      {/* Quick chips */}
      <div className="flex gap-2 overflow-x-auto rw-no-scroll">
        {['Eggs', 'Bread', 'Fruits', 'Snacks', 'Instant'].map((q) => (
          <button
            key={q}
            onClick={() => { setQuery(q); doSearch(q); }}
            className="shrink-0 text-xs font-bold px-3.5 py-1.5 rounded-full"
            style={{ background: '#FFF1EA', color: '#FF5200', border: '1px solid rgba(255,82,0,.20)' }}
          >
            {q}
          </button>
        ))}
      </div>

      {!searched && (
        <button onClick={() => doSearch('')} className="w-full text-sm font-bold py-2" style={{ color: '#FF5200' }}>
          Browse all groceries →
        </button>
      )}

      {loading && <GrocerySkeleton />}

      {/* Item grid */}
      {!loading && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item) => {
            const added = addedIds.has(item.id);
            const img   = item.imageUrl || item.img || null;
            return (
              <div
                key={item.id}
                className="glass-white rw-lift"
                style={{ borderRadius: 20, overflow: 'hidden', border: 'none', display: 'block' }}
              >
                {/* Photo or fallback tinted tile */}
                <div className="relative" style={{ height: 100 }}>
                  {img ? (
                    <img
                      src={img}
                      alt={item.name}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ background: '#F6F6F8' }}>
                      <span className="text-4xl" aria-hidden="true">{item.emoji}</span>
                    </div>
                  )}
                  {img && (
                    <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,.18)' }} />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-black truncate" style={{ color: '#1B1B1F' }}>{item.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#9B9B9B' }}>{item.unit}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <span className="rw-money text-base" style={{ color: '#1B1B1F' }}>{formatRupees(item.price)}</span>
                    <button
                      onClick={() => handleAdd(item)}
                      disabled={added}
                      className="w-9 h-9 rounded-full flex items-center justify-center font-black text-lg transition-all"
                      style={{ background: added ? '#DFF6EA' : '#FF5200', color: added ? '#1BA672' : 'white' }}
                      aria-label={added ? `${item.name} added` : `Add ${item.name}`}
                    >
                      {added ? '✓' : '+'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {/* Sticky basket bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-24 left-0 right-0 flex justify-center px-4 z-30">
          <button
            onClick={() => setCartOpen(true)}
            className="rw-cart-bar w-full max-w-sm flex items-center justify-center gap-2 py-4 px-6 rounded-full"
            aria-label={`View basket: ${cart.length} items, ${formatRupees(cartTotal)}`}
          >
            <ShoppingCart size={18} strokeWidth={2.5} />
            View basket ({cart.length} items) · {formatRupees(cartTotal)}
          </button>
        </div>
      )}

      {cartOpen && (
        <CartSheet
          cart={cart}
          onClose={() => setCartOpen(false)}
          onPlaceOrder={handleOrder}
          onRemoveItem={handleRemove}
          loading={orderLoading}
          type="instamart"
        />
      )}
    </div>
  );
}

/* ─── Dineout tab ─────────────────────────────────────────── */
function DineoutTab({ onSelect }) {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    setLoading(true);
    try { const res = await searchDineout({}); setRestaurants(res); setLoaded(true); }
    finally { setLoading(false); }
  };

  if (!loaded && !loading) {
    return (
      <div className="text-center py-14 rw-fadeup">
        <div className="text-6xl mb-4" aria-hidden="true">🍽️</div>
        <h2 className="rw-h2" style={{ color: '#1B1B1F' }}>Discover restaurants nearby</h2>
        <p className="text-sm mt-1 mb-6" style={{ color: '#9B9B9B' }}>Find great deals and book a table</p>
        <button onClick={load} className="rw-btn-brand">Find restaurants</button>
      </div>
    );
  }

  if (loading) return <RestaurantSkeleton />;

  return (
    <div className="space-y-4">
      <p className="font-black" style={{ color: '#1B1B1F' }}>
        {restaurants.length} restaurants found
      </p>
      {restaurants.map((r) => (
        <button
          key={r.id}
          onClick={() => onSelect(r)}
          className="w-full text-left glass-white rw-lift"
          style={{ borderRadius: 24, overflow: 'hidden', border: 'none', display: 'block' }}
        >
          {/* Photo hero */}
          <div className="relative" style={{ height: 160 }}>
            {r.imageUrl ? (
              <img
                src={r.imageUrl}
                alt={r.name}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ background: '#FFF1EA' }}>
                <span className="text-6xl" aria-hidden="true">{r.emoji}</span>
              </div>
            )}
            <div className="absolute inset-0 rw-scrim" />
            <div className="absolute top-3 right-3 rw-rating">★ {r.rating}</div>
            <div
              className="absolute bottom-0 left-0 right-0 px-4 py-3"
            >
              <p className="text-white font-black text-base">{r.name}</p>
              <p className="text-white/70 text-sm">{r.cuisine} · {r.area}</p>
            </div>
          </div>

          <div className="px-4 pb-4 pt-3 space-y-2">
            <p className="text-sm font-semibold" style={{ color: '#6B6B76' }}>
              {r.cuisine} · ₹{r.avgCostForTwo} for 2
            </p>
            <div
              className="flex items-center justify-between rounded-[12px] px-3 py-2"
              style={{ background: '#DFF6EA' }}
            >
              <span className="text-xs font-bold" style={{ color: '#1BA672' }}>🎁 {r.offer}</span>
              <span className="text-[11px] font-semibold" style={{ color: '#1BA672' }}>+2 more</span>
            </div>
            <p className="text-[11px] font-semibold" style={{ color: '#9B9B9B' }}>
              💳 Up to 10% off with bank offers
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}

/* ─── Dineout detail ─────────────────────────────────────── */
function DineoutDetailView({ restaurant: r, onBack }) {
  const { dispatch, notify } = useApp();
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [people, setPeople] = useState(2);
  const [loading, setLoading] = useState(false);
  const [booked, setBooked] = useState(null);
  const [showSplit, setShowSplit] = useState(false);
  const [billAmount, setBillAmount] = useState('');
  const [selectedFriends, setSelectedFriends] = useState([]);

  const estimated = Math.round((r.avgCostForTwo / 2) * people);

  const handleBook = async () => {
    if (!selectedSlot) return;
    setLoading(true);
    try {
      await new Promise((res) => setTimeout(res, 600));
      const booking = {
        id: `BK${Date.now()}`, restaurant: r, slot: selectedSlot,
        people, status: 'Confirmed', estimatedCost: estimated,
        type: 'dineout', emoji: r.emoji,
      };
      dispatch({ type: 'PLACE_ORDER', payload: { ...booking, items: [{ name: r.name, price: estimated }], total: estimated } });
      setBooked(booking);
      notify('success', `Table booked at ${r.name}!`);
    } finally { setLoading(false); }
  };

  const toggleFriend = (id) =>
    setSelectedFriends((prev) => prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]);

  const splitAmount = selectedFriends.length > 0 && billAmount
    ? Math.ceil(Number(billAmount) / (selectedFriends.length + 1)) : null;

  /* Bill split view */
  if (showSplit) {
    return (
      <div className="rw-page pb-24 space-y-5">
        <div className="px-4 pt-5 flex items-center gap-3">
          <button
            onClick={() => setShowSplit(false)}
            className="rw-arrow-btn-white" aria-label="Go back"
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>
          <h2 className="rw-h2" style={{ color: '#1B1B1F' }}>Bill Split 💸</h2>
        </div>

        <div className="px-4 space-y-4">
          <div className="rw-card p-4">
            <label className="text-sm font-black block mb-3" style={{ color: '#1B1B1F' }}>Total bill amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-lg" style={{ color: '#FF5200' }}>₹</span>
              <input
                type="number" value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="0"
                className="w-full pl-10 pr-4 py-3.5 rounded-[20px] text-2xl font-black focus:outline-none"
                style={{ border: '1.5px solid #ECECF0', color: '#1B1B1F', fontFamily: 'Plus Jakarta Sans' }}
                aria-label="Total bill amount"
              />
            </div>
          </div>

          <div className="rw-card p-4">
            <p className="text-sm font-black mb-3" style={{ color: '#1B1B1F' }}>Who's coming?</p>
            <div className="grid grid-cols-3 gap-2">
              {MOCK_FRIENDS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => toggleFriend(f.id)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-[20px] transition-all"
                  style={{
                    border: selectedFriends.includes(f.id) ? '2px solid #FF5200' : '2px solid #ECECF0',
                    background: selectedFriends.includes(f.id) ? '#FFF1EA' : 'white',
                  }}
                  aria-pressed={selectedFriends.includes(f.id)}
                >
                  <span className="text-2xl" aria-hidden="true">{f.avatar}</span>
                  <span className="text-xs font-bold" style={{ color: '#1B1B1F' }}>{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          {splitAmount && (
            <div
              className="rounded-[24px] p-5 text-center"
              style={{ background: '#DFF6EA' }}
            >
              <p className="text-sm font-semibold" style={{ color: '#1BA672' }}>Each person pays</p>
              <p className="rw-money text-4xl mt-1" style={{ color: '#1B1B1F' }}>{formatRupees(splitAmount)}</p>
              <p className="text-xs mt-1" style={{ color: '#1BA672' }}>
                {selectedFriends.length + 1} people splitting {formatRupees(Number(billAmount))}
              </p>
            </div>
          )}

          <button
            onClick={() => { notify('success', 'Split request sent!'); setShowSplit(false); }}
            disabled={!billAmount || selectedFriends.length === 0}
            className="rw-btn-black w-full py-4"
            style={{ borderRadius: 24, fontSize: 15, opacity: (!billAmount || selectedFriends.length === 0) ? 0.4 : 1 }}
          >
            Send split request 📲
          </button>
        </div>
      </div>
    );
  }

  /* Booking confirmation */
  if (booked) {
    return (
      <div className="rw-page pb-24 px-4 pt-8 rw-fadeup">
        <div className="text-center space-y-5">
          <div className="text-6xl" aria-hidden="true">{r.emoji}</div>
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto" style={{ background: '#DFF6EA' }}>
            <span className="text-3xl" aria-hidden="true">✅</span>
          </div>
          <h2 className="rw-h1" style={{ color: '#1B1B1F' }}>Table Booked!</h2>
          <p style={{ color: '#6B6B76' }}>{r.name}</p>

          <div className="rw-card p-5 text-left space-y-3">
            {[
              ['Slot', booked.slot],
              ['People', booked.people],
              ['Est. cost', formatRupees(booked.estimatedCost)],
              ['Booking ID', booked.id],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between text-sm" style={{ borderBottom: '1px solid #ECECF0', paddingBottom: 8 }}>
                <span style={{ color: '#9B9B9B' }}>{label}</span>
                <span className="font-bold" style={{ color: '#1B1B1F' }}>{value}</span>
              </div>
            ))}
          </div>

          <button onClick={() => setShowSplit(true)} className="rw-btn-brand w-full py-4" style={{ borderRadius: 24, fontSize: 15 }}>
            Split the bill 💸
          </button>
          <button onClick={onBack} className="w-full text-sm font-semibold py-2" style={{ color: '#FF5200' }}>
            Back to Explore
          </button>
        </div>
      </div>
    );
  }

  /* Restaurant detail */
  return (
    <div className="rw-page pb-24 space-y-5">
      <div className="px-4 pt-4 flex items-center gap-3">
        <button onClick={onBack} className="rw-arrow-btn-white" aria-label="Go back">
          <ChevronLeft size={18} strokeWidth={2.5} />
        </button>
      </div>

      <div className="px-4 space-y-4">
        <div className="glass-white overflow-hidden" style={{ border: 'none', borderRadius: 24 }}>
          {/* Photo hero */}
          <div className="relative" style={{ height: 200 }}>
            {r.imageUrl ? (
              <img
                src={r.imageUrl}
                alt={r.name}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ background: '#FFF1EA' }}>
                <span className="text-7xl" aria-hidden="true">{r.emoji}</span>
              </div>
            )}
            <div className="absolute inset-0 rw-scrim" />
            <div className="absolute top-3 right-3 rw-rating">★ {r.rating}</div>
          </div>
          <div className="p-5">
            <h2 className="rw-h2" style={{ color: '#1B1B1F' }}>{r.name}</h2>
            <p className="text-sm mt-1" style={{ color: '#6B6B76' }}>{r.cuisine}</p>
            <div className="mt-3 rounded-[16px] px-3 py-2.5" style={{ background: '#FFF1EA' }}>
              <p className="text-sm font-bold" style={{ color: '#FF5200' }}>🎁 {r.offer}</p>
            </div>
          </div>
        </div>

        {/* Guest count */}
        <div className="rw-card p-5">
          <p className="text-sm font-black mb-4" style={{ color: '#1B1B1F' }}>How many people?</p>
          <div className="flex items-center justify-center gap-5">
            <button
              onClick={() => setPeople((p) => Math.max(1, p - 1))}
              className="w-11 h-11 rounded-full border-2 flex items-center justify-center font-black"
              style={{ borderColor: '#ECECF0' }}
              aria-label="Decrease guests"
            >
              <Minus size={16} strokeWidth={2.5} />
            </button>
            <span className="rw-money text-4xl" style={{ color: '#1B1B1F', minWidth: 48, textAlign: 'center' }}>
              {people}
            </span>
            <button
              onClick={() => setPeople((p) => Math.min(8, p + 1))}
              className="w-11 h-11 rounded-full flex items-center justify-center font-black"
              style={{ background: '#FF5200', color: 'white' }}
              aria-label="Increase guests"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>
          <p className="text-center text-sm mt-3 font-semibold" style={{ color: '#6B6B76' }}>
            Est. cost: <span className="rw-money font-black" style={{ color: '#1B1B1F' }}>{formatRupees(estimated)}</span>
          </p>
        </div>

        {/* Slot picker */}
        <div className="rw-card p-5">
          <p className="text-sm font-black mb-3" style={{ color: '#1B1B1F' }}>Pick a time slot</p>
          <div className="flex flex-wrap gap-2">
            {r.slots.map((slot) => (
              <button
                key={slot}
                onClick={() => setSelectedSlot(slot)}
                className="px-4 py-2 rounded-full text-sm font-bold transition-all"
                style={{
                  border: selectedSlot === slot ? '2px solid #FF5200' : '2px solid #ECECF0',
                  background: selectedSlot === slot ? '#FFF1EA' : 'white',
                  color: selectedSlot === slot ? '#FF5200' : '#6B6B76',
                }}
                aria-pressed={selectedSlot === slot}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleBook}
          disabled={!selectedSlot || loading}
          className="rw-btn-brand w-full py-4"
          style={{ borderRadius: 24, fontSize: 15, opacity: !selectedSlot ? 0.5 : 1 }}
        >
          {loading ? 'Booking…' : `Book table · ${formatRupees(estimated)}`}
        </button>
      </div>
    </div>
  );
}

/* ─── MAIN ─────────────────────────────────────────────── */
export function ExploreScreen() {
  const [tab, setTab] = useState('instamart');
  const [dineoutDetail, setDineoutDetail] = useState(null);
  const [activeFilter, setActiveFilter] = useState(null);

  if (dineoutDetail) {
    return <DineoutDetailView restaurant={dineoutDetail} onBack={() => setDineoutDetail(null)} />;
  }

  return (
    <div className="rw-page pb-28">

      {/* ── COMPACT WHITE HEADER ─────────────────────── */}
      <div
        className="px-4 md:px-6 pt-6 pb-4"
        style={{ background: 'white', borderBottom: '1px solid #ECECF0' }}
      >
        <h1 className="rw-h1" style={{ color: '#1B1B1F' }}>Explore</h1>
        <p className="text-sm mt-1" style={{ color: '#6B6B76' }}>Groceries, dining deals and more</p>

        {/* Pill segmented control */}
        <div
          className="flex mt-4 p-1 rounded-full"
          style={{ background: '#F6F6F8', border: '1px solid #ECECF0', maxWidth: 320 }}
          role="tablist"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2 rounded-full text-sm font-bold transition-all gap-1.5 inline-flex items-center justify-center"
              style={{
                background: tab === t.id ? '#FF5200' : 'transparent',
                color: tab === t.id ? 'white' : '#6B6B76',
                boxShadow: tab === t.id ? '0 2px 8px rgba(255,82,0,.30)' : 'none',
              }}
              role="tab"
              aria-selected={tab === t.id}
            >
              <span aria-hidden="true">{t.emoji}</span> {t.label}
            </button>
          ))}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto rw-no-scroll mt-3" role="group" aria-label="Filters">
          {FILTER_CHIPS.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(activeFilter === f ? null : f)}
              className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-all"
              style={{
                background: activeFilter === f ? '#FF5200' : 'white',
                color: activeFilter === f ? 'white' : '#6B6B76',
                border: activeFilter === f ? '1px solid #FF5200' : '1px solid #ECECF0',
              }}
              aria-pressed={activeFilter === f}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 md:px-6 pt-5">
        {tab === 'instamart' ? (
          <InstamartTab />
        ) : (
          <DineoutTab onSelect={setDineoutDetail} />
        )}
      </div>
    </div>
  );
}
