import { useState, useRef, useEffect } from 'react';
import { Send, ShoppingCart, Sparkles, Mic, Clock, Leaf } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { searchFood, addToCart, removeFromCart, placeFoodOrder } from '../services/foodService.js';
import { MOCK_DISHES } from '../data/mock.js';
import { formatRupees } from '../utils/budget.js';
import { CartSheet } from '../components/CartSheet.jsx';

/* ═══════════════════════════════════════════════════════════
   DISH IMAGE MAP
   Keyed by lowercase dish-name fragment → Unsplash photo.
   The resolver walks these keys in order and returns the first
   match, so more-specific keys should come before generic ones.
═══════════════════════════════════════════════════════════ */
const DISH_IMAGES = {
  // Specific dishes
  'dal makhani':    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=85',
  'vada pav':       'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=400&q=85',
  'egg bhurji':     'https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&w=400&q=85',
  'paneer butter':  'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=85',
  'hakka noodles':  'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=85',
  'chicken biryani':'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=85',
  'masala dosa':    'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  'dosa':           'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  'veg zinger':     'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=85',
  'burger':         'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=85',
  'samosa':         'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=85',
  'kathi roll':     'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  'paneer tikka':   'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=85',
  'idli vada':      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  'idli':           'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  'thali':          'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=400&q=85',
  'pizza':          'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=85',
  'omelette':       'https://images.unsplash.com/photo-1612240498936-65f5101365d2?auto=format&fit=crop&w=400&q=85',
  'misal pav':      'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=400&q=85',
  'upma':           'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  'fried rice':     'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=85',
  'bread pakora':   'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=85',
  'pav bhaji':      'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=400&q=85',
  'biryani':        'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=85',
  'noodles':        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=85',
  'wrap':           'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  'roll':           'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  'chicken':        'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=85',
  'paneer':         'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=85',
  'egg':            'https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&w=400&q=85',
  'rice':           'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=85',
  'roti':           'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  'snack':          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=85',
  'breakfast':      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=85',
};

const SUGGESTION_IMAGES = {
  'Dinner under ₹150': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=320&q=80',
  'Cheap breakfast':   'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=320&q=80',
  'Something spicy':   'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=320&q=80',
  'Veg options':       'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=320&q=80',
  'Under ₹100':        'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=320&q=80',
  'Quick snack':       'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=320&q=80',
};

/* Fallback for dishes we can't match */
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=85';

function getDishImage(dish) {
  /* 1. If the live API already supplies an image URL, use it */
  if (dish.image || dish.imageUrl || dish.img) return dish.image || dish.imageUrl || dish.img;

  /* 2. Walk the lookup table against the dish name */
  const name = (dish.name || '').toLowerCase();
  for (const [key, url] of Object.entries(DISH_IMAGES)) {
    if (name.includes(key)) return url;
  }

  /* 3. Try cuisine */
  const cuisine = (dish.cuisine || '').toLowerCase();
  if (cuisine.includes('biryani'))    return DISH_IMAGES['biryani'];
  if (cuisine.includes('south'))      return DISH_IMAGES['idli'];
  if (cuisine.includes('chinese'))    return DISH_IMAGES['noodles'];
  if (cuisine.includes('north'))      return DISH_IMAGES['paneer butter'];
  if (cuisine.includes('fast food'))  return DISH_IMAGES['burger'];
  if (cuisine.includes('breakfast'))  return DISH_IMAGES['breakfast'];

  return FALLBACK_IMAGE;
}

/* ─── Quick suggestions ────────────────────────────────── */
const QUICK_SUGGESTIONS = [
  'Dinner under ₹150',
  'Cheap breakfast',
  'Something spicy',
  'Veg options',
  'Under ₹100',
  'Quick snack',
];

function parseQuery(text) {
  const lower = text.toLowerCase();
  const priceMatch = lower.match(/(?:under|below|within|₹|rs\.?)\s*(\d+)/);
  const maxPrice = priceMatch ? parseInt(priceMatch[1]) : null;
  const veg = lower.includes('veg') && !lower.includes('non-veg') ? true : null;

  // Strip price qualifiers and generic meal-time/filler words to get searchable keywords
  const FILLER = /\b(under|below|within|dinner|lunch|breakfast|meal|food|something|options?|cheap|quick)\b/gi;
  const keywords = text
    .replace(/₹\s*\d+|rs\.?\s*\d+/gi, '')
    .replace(FILLER, '')
    .trim();

  // Map canned suggestions that don't have an explicit price
  if (!maxPrice) {
    if (lower.includes('cheap breakfast') || lower.includes('breakfast')) return { maxPrice: 80,  veg, keywords: 'breakfast' };
    if (lower.includes('quick snack')     || lower.includes('snack'))     return { maxPrice: 60,  veg, keywords: 'snack' };
    if (lower.includes('something spicy') || lower.includes('spicy'))     return { maxPrice: 150, veg, keywords: 'spicy' };
    if (lower.includes('veg'))                                             return { maxPrice: 150, veg: true, keywords };
  }

  return { maxPrice, veg, keywords };
}

/* ─── Typing indicator ─────────────────────────────────── */
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 rw-fadeup">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
        style={{ background: '#FF5200' }}
        aria-hidden="true"
      >
        <img
          src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=64&q=60"
          alt="" className="w-full h-full object-cover"
        />
      </div>
      <div
        className="rounded-[20px] rounded-bl-sm px-4 py-3 glass-white"
        style={{ border: 'none' }}
        role="status" aria-label="Runway is thinking"
      >
        <div className="flex gap-1.5 py-0.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ background: '#FF5200', animation: `rw-pulse 1s ${i * 0.2}s ease-in-out infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Dish card — full-bleed photo ─────────────────────── */
function DishCard({ dish, onAdd, onSelect, added }) {
  const imgSrc = getDishImage(dish);

  return (
    <div
      className="shrink-0 glass-white rw-lift"
      style={{ width: 192, minHeight: 280, borderRadius: 24, overflow: 'visible', border: 'none', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 20px rgba(0,0,0,.10)' }}
    >
      {/* Full-bleed photo — 160px tall — clicking opens chat about this dish */}
      <button
        onClick={() => onSelect(dish)}
        className="relative shrink-0 w-full text-left"
        style={{ height: 160, borderRadius: '24px 24px 0 0', overflow: 'hidden', display: 'block', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        aria-label={`Tell me more about ${dish.name}`}
      >
        <img
          src={imgSrc}
          alt={dish.name}
          width={192}
          height={160}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />

        {/* Deep scrim so bottom text is always readable */}
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,.78) 0%, rgba(0,0,0,.18) 55%, transparent 100%)' }}
        />

        {/* Rating badge — top right */}
        <div className="absolute top-2 right-2 rw-rating">
          ★ {dish.rating}
        </div>

        {/* Veg indicator — top left */}
        {dish.veg && (
          <div
            className="absolute top-2 left-2 w-5 h-5 rounded flex items-center justify-center"
            style={{ background: 'white', border: '1.5px solid #1BA672' }}
            aria-label="Vegetarian"
          >
            <div className="w-2 h-2 rounded-full" style={{ background: '#1BA672' }} />
          </div>
        )}

        {/* Name + restaurant — bottom overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-3">
          <p className="text-white font-black text-sm leading-tight">{dish.name}</p>
          <p className="text-white/65 text-[11px] mt-0.5 truncate">{dish.restaurant}</p>
        </div>
      </button>

      {/* Card body */}
      <div className="flex flex-col gap-2 p-3" style={{ flex: 1, minHeight: 110, borderRadius: '0 0 24px 24px', background: 'white' }}>
        {/* ETA row */}
        <div className="flex items-center gap-1 text-[11px]" style={{ color: '#9B9B9B' }}>
          <Clock size={11} strokeWidth={2.5} />
          <span>{dish.eta}</span>
        </div>

        {/* Budget strip */}
        <div className="rw-mint-strip fits">✓ Fits your budget</div>

        {/* Price + Add button */}
        <div className="flex items-center justify-between mt-auto pt-1">
          <span className="rw-money text-sm font-black" style={{ color: '#1B1B1F' }}>
            {formatRupees(dish.price)}
          </span>
          <button
            onClick={() => onAdd(dish)}
            disabled={added}
            className="text-xs font-bold px-3 py-1.5 rounded-full transition-all min-h-[32px]"
            style={{
              background: added ? '#DFF6EA' : '#FF5200',
              color: added ? '#1BA672' : 'white',
              border: added ? '1.5px solid #1BA672' : 'none',
            }}
            aria-label={added ? `${dish.name} added` : `Add ${dish.name}`}
          >
            {added ? '✓ Added' : '+ Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Quick-suggestion prompt card — full-bleed photo ─── */
function SuggestionCard({ label, onSelect }) {
  const img = SUGGESTION_IMAGES[label] || FALLBACK_IMAGE;
  return (
    <button
      onClick={() => onSelect(label)}
      className="relative overflow-hidden text-left rw-lift"
      style={{ borderRadius: 20, height: 100, background: '#1B1B1F', border: 'none' }}
      aria-label={`Search: ${label}`}
    >
      {/* Cover photo */}
      <img
        src={img}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover"
        loading="lazy"
      />
      {/* Scrim */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,.72) 0%, rgba(0,0,0,.20) 60%, transparent 100%)' }}
      />
      {/* Label */}
      <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
        <p className="text-white text-xs font-black leading-tight">{label}</p>
      </div>
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════════════════ */
export function PlannerScreen() {
  const { state, dispatch, todayRemaining, notify } = useApp();
  const [input, setInput]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [cart, setCart]             = useState([]);
  const [cartOpen, setCartOpen]     = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [addedIds, setAddedIds]     = useState(new Set());
  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);

  const messages  = state.chatMessages;
  const cartTotal = cart.reduce((s, i) => s + i.price * (i.quantity || 1), 0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);


  const sendMessage = async (text) => {
    if (!text.trim()) return;
    setInput('');
    setLoading(true);
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'user', text, id: Date.now() } });

    try {
      const { maxPrice, veg, keywords } = parseQuery(text);
      const effectiveMax = maxPrice || todayRemaining;
      await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));
      const dishes = await searchFood({
        query: keywords,
        maxPrice: effectiveMax,
        veg: state.user.foodPref === 'veg' ? true : veg,
      });

      if (!dishes.length) {
        dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'bot', text: 'No matches right now. Try a wider budget or different keywords.', id: Date.now() } });
        return;
      }

      // Pick up to 5 results, sorted by rating
      const top = dishes.sort((a, b) => b.rating - a.rating).slice(0, 5);

      // Find unique restaurants among results
      const restaurants = [...new Set(top.map(d => d.restaurant))];
      const restText = restaurants.length === 1
        ? `from ${restaurants[0]}`
        : `across ${restaurants.length} restaurants: ${restaurants.join(', ')}`;

      const minPrice = Math.min(...top.map(d => d.price));
      const maxFound = Math.max(...top.map(d => d.price));

      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          role: 'bot',
          text: `Found ${top.length} options ${restText}. Prices range from ${formatRupees(minPrice)} to ${formatRupees(maxFound)} — all within your budget.`,
          dishes: top,
          id: Date.now(),
        },
      });
    } catch {
      dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'bot', text: 'Something went wrong — try again!', id: Date.now() } });
    } finally {
      setLoading(false);
    }
  };

  const handleDishSelect = async (dish) => {
    // Show the user's "tap" as a message, then reply with similar dishes + context
    const userText = `Tell me more about ${dish.name}`;
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'user', text: userText, id: Date.now() } });
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 500 + Math.random() * 300));
      // Find similar dishes by cuisine, excluding the one already shown
      const similar = MOCK_DISHES.filter(
        (d) => d.cuisine === dish.cuisine && d.id !== dish.id &&
          (state.user.foodPref === 'veg' ? d.veg : true)
      ).slice(0, 2);
      const leftAfter = todayRemaining - dish.price;
      const budgetNote = leftAfter >= 0
        ? `It fits your budget — you'd have ${formatRupees(leftAfter)} left today.`
        : `It's ${formatRupees(Math.abs(leftAfter))} over your remaining budget.`;
      const replyText = `${dish.name} from ${dish.restaurant} is rated ★${dish.rating} and arrives in ${dish.eta}. ${budgetNote}${similar.length ? " Here are similar options too:" : ""}`;
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          role: 'bot',
          text: replyText,
          dishes: [dish, ...similar],
          id: Date.now(),
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (dish) => {
    const updated = await addToCart(dish);
    setCart(updated);
    setAddedIds((prev) => new Set([...prev, dish.id]));
    const cartTotalNow = updated.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
    const leftAfter = todayRemaining - cartTotalNow;
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'bot', text: `Added! You'll have ${formatRupees(Math.max(0, leftAfter))} left today after this order.`, id: Date.now() } });
  };

  const handleRemoveFromCart = async (id) => {
    const updated = await removeFromCart(id);
    setCart(updated);
    setAddedIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  };

  const handleQuantityChange = (id, qty) => {
    if (qty <= 0) handleRemoveFromCart(id);
    else setCart((prev) => prev.map((i) => i.id === id ? { ...i, quantity: qty } : i));
  };

  const handlePlaceOrder = async (cartItems) => {
    setOrderLoading(true);
    try {
      const order = await placeFoodOrder(cartItems);
      dispatch({ type: 'PLACE_ORDER', payload: { ...order, emoji: cartItems[0]?.emoji || '🍛' } });
      setCart([]); setAddedIds(new Set()); setCartOpen(false);
      dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { role: 'bot', text: `Order placed! 🎉 Order ID: ${order.id}. I'm tracking it for you.`, id: Date.now() } });
      notify('success', 'Order placed successfully!');
    } catch {
      notify('error', 'Could not place order. Try again.');
    } finally {
      setOrderLoading(false);
    }
  };

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 64px)', background: '#FFFFFF' }}>

      {/* ── TOP BAR ───────────────────────────────────── */}
      <div
        className="shrink-0 flex items-center justify-between px-4 md:px-6 py-3"
        style={{ background: 'white', borderBottom: '1px solid #ECECF0' }}
      >
        <div className="flex items-center gap-3">
          {/* AI avatar — tiny food photo in a circle */}
          <div
            className="w-9 h-9 rounded-xl overflow-hidden shrink-0"
            style={{ border: '2px solid #FF5200' }}
          >
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=72&q=70"
              alt="Runway AI"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="font-black text-sm" style={{ color: '#1B1B1F' }}>Meal Planner</h1>
            <p className="text-[11px] font-semibold" style={{ color: '#FF5200' }}>
              {formatRupees(todayRemaining)} left today
            </p>
          </div>
        </div>

        {cart.length > 0 && (
          <button
            onClick={() => setCartOpen(true)}
            className="relative flex items-center gap-2 px-3 py-2 rounded-full text-sm font-bold"
            style={{ background: '#FF5200', color: 'white', boxShadow: '0 4px 14px rgba(255,82,0,.30)' }}
            aria-label={`View cart: ${cart.length} items, ${formatRupees(cartTotal)}`}
          >
            <ShoppingCart size={15} strokeWidth={2.5} />
            {formatRupees(cartTotal)}
            <span
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center"
              style={{ background: '#1B1B1F', color: 'white' }}
            >
              {cart.length}
            </span>
          </button>
        )}
      </div>

      {/* ── MESSAGES ──────────────────────────────────── */}
      <div
        className="flex-1 overflow-y-auto px-4 md:px-6 py-5 space-y-5"
        style={{ background: '#F6F6F8' }}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >

        {/* ── EMPTY STATE — photo grid of suggestion cards ── */}
        {messages.length === 0 && (
          <div className="rw-fadeup">
            {/* Hero food photo banner */}
            <div
              className="relative overflow-hidden mb-5"
              style={{ borderRadius: 20, height: 140 }}
            >
              <img
                src="https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=800&q=80"
                alt="Delicious food spread"
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div
                className="absolute inset-0 flex flex-col items-center justify-center text-center"
                style={{ background: 'rgba(0,0,0,.45)' }}
              >
                <p className="text-white font-black text-xl">What are you craving?</p>
                <p className="text-white/75 text-sm mt-1">Tell me your budget — I'll find the best options.</p>
              </div>
            </div>

            {/* 2-column suggestion card grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {QUICK_SUGGESTIONS.map((s) => (
                <SuggestionCard key={s} label={s} onSelect={sendMessage} />
              ))}
            </div>
          </div>
        )}

        {/* ── MESSAGES ─────────────────────────────────── */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 rw-fadeup ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {/* Bot avatar — small food photo circle */}
            {msg.role === 'bot' && (
              <div
                className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-1"
                style={{ border: '2px solid #FF5200' }}
                aria-hidden="true"
              >
                <img
                  src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=64&q=60"
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className={`max-w-[88%] space-y-3 flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              {/* Text bubble */}
              <div
                className="px-4 py-2.5 text-sm font-medium leading-relaxed"
                style={{
                  borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  background: msg.role === 'user' ? '#FF5200' : 'white',
                  color: msg.role === 'user' ? 'white' : '#1B1B1F',
                  boxShadow: 'var(--shadow-card)',
                  border: msg.role === 'user' ? 'none' : '1px solid #ECECF0',
                }}
              >
                {msg.text}
              </div>

              {/* Dish carousel */}
              {msg.dishes?.length > 0 && (
                <div className="flex gap-3 overflow-x-auto rw-no-scroll pb-3 pr-4 pt-1 w-full max-w-[min(100vw,100%)]" style={{ WebkitOverflowScrolling: 'touch', marginLeft: '-16px', paddingLeft: '16px', width: 'calc(100% + 32px)' }}>
                  {msg.dishes.map((dish) => (
                    <DishCard
                      key={dish.id}
                      dish={dish}
                      onAdd={handleAddToCart}
                      onSelect={handleDishSelect}
                      added={addedIds.has(dish.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* ── QUICK CHIPS (after first message) ─────────── */}
      {messages.length > 0 && (
        <div
          className="shrink-0 flex gap-2 overflow-x-auto rw-no-scroll px-4 md:px-6 py-2.5"
          style={{ background: '#F6F6F8', borderTop: '1px solid #ECECF0' }}
          aria-label="Quick suggestions"
        >
          {QUICK_SUGGESTIONS.slice(0, 5).map((s) => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: 'white', color: '#FF5200', border: '1px solid rgba(255,82,0,.20)' }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── INPUT BAR ─────────────────────────────────── */}
      <div
        className="shrink-0 px-4 md:px-6 py-3"
        style={{ background: 'white', borderTop: '1px solid #ECECF0', boxShadow: '0 -4px 16px rgba(0,0,0,.04)' }}
      >
        <div
          className="flex items-center gap-2 px-4 py-2.5 rounded-full"
          style={{ background: '#F6F6F8', border: '1px solid #ECECF0' }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            placeholder="Dinner under ₹150…"
            className="flex-1 text-sm font-medium bg-transparent focus:outline-none"
            style={{ color: '#1B1B1F' }}
            aria-label="Type your food query"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all"
            style={{
              background: input.trim() ? '#FF5200' : '#ECECF0',
              boxShadow: input.trim() ? '0 4px 12px rgba(255,82,0,.30)' : 'none',
            }}
            aria-label="Send message"
          >
            <Send size={14} style={{ color: input.trim() ? 'white' : '#9B9B9B' }} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {cartOpen && (
        <CartSheet
          cart={cart}
          onClose={() => setCartOpen(false)}
          onPlaceOrder={handlePlaceOrder}
          onRemoveItem={handleRemoveFromCart}
          onQuantityChange={handleQuantityChange}
          loading={orderLoading}
          type="food"
        />
      )}
    </div>
  );
}
