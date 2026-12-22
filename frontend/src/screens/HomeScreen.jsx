import { useRef, useState, useEffect } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Mic, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { RunwayMeter } from '../components/RunwayMeter.jsx';
import { SmartSwitchBanner } from '../components/SmartSwitchBanner.jsx';
import { formatRupees } from '../utils/budget.js';

/* ─── Unsplash food photos ─────────────────────────────── */
const IMGS = {
  heroMain:    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=700&q=85',
  heroBiryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&q=80',
  heroNoodles: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80',
  heroBurger:  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=360&q=80',
  svcFood:     'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
  svcGrocery:  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
  svcDineout:  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=80',
  dish1:       'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=80',
  dish2:       'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80',
  dish3:       'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80',
  dish4:       'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
  rest1:       'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=500&q=80',
  rest2:       'https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?auto=format&fit=crop&w=500&q=80',
  rest3:       'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80',
  banner1:     'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=800&q=80',
  banner2:     'https://images.unsplash.com/photo-1543362906-acfc16c67564?auto=format&fit=crop&w=800&q=80',
  banner3:     'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
};

const CATEGORIES = [
  { id: 'budget', label: 'Under ₹100', img: IMGS.dish3 },
  { id: 'veg',    label: 'Veg',        img: IMGS.dish2 },
  { id: 'bfast',  label: 'Breakfast',  img: IMGS.dish1 },
  { id: 'snacks', label: 'Snacks',     img: IMGS.dish4 },
  { id: 'thali',  label: 'Thali',      img: IMGS.heroBiryani },
  { id: 'groc',   label: 'Groceries',  img: IMGS.svcGrocery },
  { id: 'dine',   label: 'Dineout',    img: IMGS.svcDineout },
  { id: 'offers', label: 'Offers',     img: IMGS.heroBurger },
];

const BANNERS = [
  { img: IMGS.banner1, title: '₹150 plan for today',           sub: 'Handpicked budget meals' },
  { img: IMGS.banner2, title: 'Stock up under ₹120',           sub: 'Groceries that last the week' },
  { img: IMGS.banner3, title: 'Weekend dinner, split the bill', sub: 'Dineout with friends' },
];

const RESTAURANTS = [
  { img: IMGS.rest1, name: 'Punjab Dhaba', cuisine: 'North Indian', cost: '₹200 for one', dist: '0.4 km', rating: 4.5, offer: 'Flat 20% off on pre-booking', extra: '+3 more' },
  { img: IMGS.rest2, name: 'Mumbai Chowk', cuisine: 'Street Food',  cost: '₹120 for one', dist: '0.7 km', rating: 4.3, offer: 'Free dessert on orders over ₹200', extra: '+2 more' },
  { img: IMGS.rest3, name: 'South Spice',  cuisine: 'South Indian', cost: '₹100 for one', dist: '1.1 km', rating: 4.6, offer: 'Combo meal at ₹99', extra: '+4 more' },
];

const DISHES = [
  { img: IMGS.dish1, name: 'Butter Chicken', rest: 'Punjab Dhaba',  price: 149 },
  { img: IMGS.dish2, name: 'Pav Bhaji',      rest: 'Mumbai Chowk', price: 89  },
  { img: IMGS.dish3, name: 'Idli Sambar',    rest: 'South Spice',  price: 59  },
  { img: IMGS.dish4, name: 'Veg Fried Rice', rest: 'Wok Express',  price: 119 },
];

function greeting(name) {
  const h = new Date().getHours();
  if (h < 12) return `Good morning, ${name} ☀️`;
  if (h < 17) return `Good afternoon, ${name} 👋`;
  return `Good evening, ${name} 🌙`;
}

/* ─── SVG day ring ─────────────────────────────────────── */
function DayRing({ pct, color, size = 80, strokeW = 7, children }) {
  const r  = (size - strokeW * 2) / 2;
  const c  = 2 * Math.PI * r;
  const fx = c * (1 - pct / 100);
  const cx = size / 2, cy = size / 2;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth={strokeW} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={strokeW}
          strokeDasharray={c} strokeDashoffset={fx} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset .9s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ─── Status pill ──────────────────────────────────────── */
function StatusPill({ status, label }) {
  const cfg = {
    ahead:      { dot: '#1BA672', cls: 'rw-pill-success' },
    'on-track': { dot: '#F5A524', cls: 'rw-pill-warning' },
    behind:     { dot: '#E5484D', cls: 'rw-pill-danger'  },
  }[status] || { dot: '#F5A524', cls: 'rw-pill-warning' };
  return (
    <span className={cfg.cls}>
      <span className="w-2 h-2 rounded-full rw-pulse-dot" style={{ background: cfg.dot }} />
      {label}
    </span>
  );
}

/* ─── Dish card — white glass ──────────────────────────── */
function DishCard({ dish, todayRemaining, onNavigate }) {
  const leftAfter = todayRemaining - dish.price;
  const fits = leftAfter >= 0;
  return (
    <button
      onClick={() => onNavigate('planner')}
      className="rw-dish-card glass-white text-left rw-lift"
      style={{ border: 'none' }}
    >
      <div className="relative overflow-hidden" style={{ height: 152, borderRadius: '24px 24px 0 0' }}>
        <img src={dish.img} alt={dish.name} className="rw-dish-img" width={196} height={152} loading="lazy" />
        <div className="absolute inset-0 rw-scrim" />
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-white font-black text-sm leading-tight truncate">{dish.name}</p>
        </div>
      </div>
      <div className="p-3 space-y-2">
        <p className="text-xs" style={{ color: '#9B9B9B' }}>{dish.rest}</p>
        <div className={`rw-mint-strip ${fits ? 'fits' : 'over'}`}>
          {fits ? `✓ ${formatRupees(leftAfter)} left after this` : `Over by ${formatRupees(Math.abs(leftAfter))}`}
        </div>
        <div className="flex items-center justify-between pt-0.5">
          <span className="rw-money text-sm" style={{ color: '#1B1B1F' }}>{formatRupees(dish.price)}</span>
          <button
            className="text-xs font-bold px-3 py-1.5 rounded-full"
            style={{ background: '#FF5200', color: 'white' }}
            onClick={(e) => { e.stopPropagation(); onNavigate('planner'); }}
            aria-label={`Add ${dish.name}`}
          >
            + Add
          </button>
        </div>
      </div>
    </button>
  );
}

/* ─── Restaurant card — white glass ────────────────────── */
function RestaurantCard({ r, onNavigate }) {
  return (
    <button
      onClick={() => onNavigate('explore')}
      className="glass-white rw-lift text-left"
      style={{ width: 260, borderRadius: 24, overflow: 'hidden', border: 'none', display: 'block' }}
    >
      <div className="relative overflow-hidden" style={{ height: 160 }}>
        <img src={r.img} alt={r.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 350ms ease' }}
          width={260} height={160} loading="lazy" />
        <div className="absolute inset-0 rw-scrim" />
        <div className="absolute top-2 right-2 rw-rating">★ {r.rating}</div>
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-white font-black text-sm truncate">{r.name}</p>
          <p className="text-white/70 text-xs">{r.cuisine} · {r.cost} · {r.dist}</p>
        </div>
      </div>
      <div className="rw-offer-bar flex items-center justify-between">
        <span>🎁 {r.offer}</span>
        <span className="opacity-80">{r.extra}</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs" style={{ color: '#9B9B9B' }}>💳 Up to 10% off with bank offers</p>
      </div>
    </button>
  );
}

/* ─── Banner carousel ──────────────────────────────────── */
function BannerCarousel() {
  const [active, setActive] = useState(0);
  const tmRef = useRef(null);

  const reset = () => {
    clearTimeout(tmRef.current);
    tmRef.current = setTimeout(() => setActive((a) => (a + 1) % BANNERS.length), 5000);
  };

  useEffect(() => { reset(); return () => clearTimeout(tmRef.current); });

  return (
    <div className="relative overflow-hidden" style={{ borderRadius: 20, height: 160 }}>
      {BANNERS.map((b, i) => (
        <div
          key={i}
          className="absolute inset-0 transition-opacity duration-500"
          style={{ opacity: i === active ? 1 : 0, pointerEvents: i === active ? 'auto' : 'none' }}
        >
          <img src={b.img} alt={b.title} className="w-full h-full object-cover" loading="lazy" />
          <div className="absolute inset-0 rw-scrim-full" />
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <p className="text-white font-black text-base">{b.title}</p>
            <p className="text-white/75 text-xs mt-0.5">{b.sub}</p>
          </div>
        </div>
      ))}
      <div className="absolute bottom-3 right-4 flex gap-1.5 z-10">
        {BANNERS.map((_, i) => (
          <button
            key={i}
            onClick={() => { setActive(i); reset(); }}
            className="transition-all duration-200"
            style={{ width: i === active ? 16 : 6, height: 6, borderRadius: 3, background: i === active ? 'white' : 'rgba(255,255,255,.45)' }}
            aria-label={`Banner ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════════════════ */
export function HomeScreen() {
  const {
    state, dailyAllowance, remaining, daysLeft,
    runwayStatus, rescuePlanNeeded, todayRemaining, navigate,
  } = useApp();

  const name     = state.user.name.split(' ')[0];
  const dayPct   = Math.round((state.dayOfMonth / state.daysInMonth) * 100);
  const ringColor = runwayStatus.status === 'ahead'  ? '#1BA672'
                  : runwayStatus.status === 'behind' ? '#E5484D' : '#F5A524';

  const dishRef = useRef(null);
  const restRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const scrollRail = (ref, dir) => ref.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });

  return (
    <div className="rw-page">

      {/* ════════════════════════════════════════════════
          HERO — solid #FF5200, curves into white
      ════════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden rw-grain rw-hero-highlight"
        style={{ background: '#FF5200', borderRadius: '0 0 48px 48px', minHeight: 440, paddingTop: 32, paddingBottom: 80 }}
      >
        <div className="relative z-10 mx-auto px-5 md:px-8" style={{ maxWidth: 1200 }}>
          <div className="grid lg:grid-cols-2 gap-8 items-center">

            {/* LEFT */}
            <div>
              <div className="rw-hero-eyebrow rw-glass-chip inline-flex mb-4">{greeting(name)}</div>

              <div className="rw-hero-h1 flex items-baseline gap-3 flex-wrap">
                <span className="rw-display text-white" aria-label={`${formatRupees(todayRemaining)} left today`}>
                  {formatRupees(todayRemaining)}
                </span>
                <span className="font-bold text-white/75" style={{ fontSize: 'clamp(18px,2.5vw,28px)' }}>
                  left today
                </span>
              </div>

              <div className="rw-hero-pill mt-3">
                <StatusPill status={runwayStatus.status} label={runwayStatus.label} />
              </div>

              {/* Frosted glass search */}
              <div className="rw-hero-search rw-search-glass mt-6 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Search size={16} style={{ color: 'rgba(255,255,255,.75)' }} strokeWidth={2.5} className="shrink-0" />
                  <button
                    onClick={() => navigate('planner')}
                    className="flex-1 text-left text-sm font-medium py-1 rw-search-input-btn"
                    style={{ color: 'rgba(255,255,255,.65)' }}
                    aria-label="Search dishes, groceries or restaurants"
                  >
                    Search dishes, groceries or restaurants
                  </button>
                  <button
                    onClick={() => navigate('planner')}
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.30)' }}
                    aria-label="Voice search"
                  >
                    <Mic size={15} className="text-white" strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div className="rw-hero-chips mt-3 flex flex-wrap gap-2">
                {['Dinner under ₹150', 'Cheap breakfast', 'Veg only', 'Quick snack'].map((s) => (
                  <button key={s} onClick={() => navigate('planner')} className="rw-glass-chip" style={{ fontSize: 11 }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT — floating food collage */}
            <div
              className="hidden lg:grid gap-3" aria-hidden="true"
              style={{ gridTemplateColumns: '1fr 1fr', gridTemplateRows: '200px 200px', height: 415 }}
            >
              <div className="rw-float" style={{ borderRadius: 20, overflow: 'hidden', gridRow: 'span 2', border: '1px solid rgba(255,255,255,.25)', boxShadow: '0 20px 60px rgba(0,0,0,.24)' }}>
                <img src={IMGS.heroMain} alt="Indian thali" width={300} height={415} loading="eager" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div className="rw-float2" style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(255,255,255,.25)', boxShadow: '0 12px 40px rgba(0,0,0,.18)' }}>
                <img src={IMGS.heroBiryani} alt="Biryani" width={200} height={200} loading="eager" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="rw-float3" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,.25)', boxShadow: '0 8px 24px rgba(0,0,0,.14)' }}>
                  <img src={IMGS.heroNoodles} alt="Noodles" width={100} height={200} loading="eager" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
                <div className="rw-float4" style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,.25)', boxShadow: '0 8px 24px rgba(0,0,0,.14)' }}>
                  <img src={IMGS.heroBurger} alt="Burger" width={100} height={200} loading="eager" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════
          WHITE PAGE — below hero
      ════════════════════════════════════════════════ */}
      <div className="relative mx-auto px-4 md:px-8 pb-24 space-y-8" style={{ maxWidth: 1200 }}>

        {/* ── RUNWAY CARD — liquid white glass, overlaps hero ── */}
        <div
          className="glass-white rw-fadeup"
          style={{ marginTop: -48, padding: '24px 24px 20px', position: 'relative', zIndex: 10 }}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="rw-label" style={{ color: '#9B9B9B' }}>YOUR RUNWAY</p>
              <h2 className="rw-h3 mt-1" style={{ color: '#1B1B1F' }}>Budget tracker</h2>
            </div>
            <StatusPill status={runwayStatus.status} label={runwayStatus.label} />
          </div>

          <RunwayMeter
            monthlyBudget={state.user.monthlyBudget}
            spentSoFar={state.spentSoFar}
            dayOfMonth={state.dayOfMonth}
            daysInMonth={state.daysInMonth}
            status={runwayStatus.status}
          />

          <div className="mt-5 flex items-center gap-3">
            <div className="flex-1 grid grid-cols-3 gap-2">
              {[
                { label: 'BUDGET', val: formatRupees(state.user.monthlyBudget), color: '#1B1B1F', accent: 'rgba(0,0,0,.12)' },
                { label: 'SPENT',  val: formatRupees(state.spentSoFar),         color: '#E5484D', accent: '#E5484D' },
                { label: 'LEFT',   val: formatRupees(remaining),                color: '#1BA672', accent: '#1BA672' },
              ].map(({ label, val, color, accent }) => (
                /* inner stat tiles — glass-tile */
                <div
                  key={label}
                  className="glass-tile"
                  style={{ position: 'relative', overflow: 'hidden', padding: '14px 16px 12px' }}
                >
                  {/* coloured top accent bar */}
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, borderRadius: '2px 2px 0 0', background: accent }} />
                  <p className="rw-label" style={{ color: '#9B9B9B', fontSize: 10 }}>{label}</p>
                  <p className="rw-money text-base mt-1" style={{ color }}>{val}</p>
                </div>
              ))}
            </div>

            {/* Day ring */}
            <div className="shrink-0 flex flex-col items-center gap-1">
              <DayRing pct={dayPct} color={ringColor} size={80} strokeW={7}>
                <span className="rw-money text-lg font-black" style={{ color: '#1B1B1F' }}>{daysLeft}</span>
                <span className="rw-label" style={{ color: '#9B9B9B', fontSize: 8 }}>DAYS</span>
              </DayRing>
              <p className="text-[10px] font-semibold" style={{ color: '#9B9B9B' }}>
                {formatRupees(dailyAllowance)}/day
              </p>
            </div>
          </div>
        </div>

        {/* ── RESCUE ALERT — danger glass ─────────────────── */}
        {rescuePlanNeeded && (
          <button
            onClick={() => navigate('rescue')}
            className="rw-fadeup-d1 w-full flex items-start gap-3 rounded-[20px] px-5 py-4 text-left rw-lift"
            style={{
              background: 'rgba(253,231,232,0.72)',
              backdropFilter: 'blur(20px) saturate(160%)',
              WebkitBackdropFilter: 'blur(20px) saturate(160%)',
              border: '1px solid rgba(229,72,77,0.35)',
              boxShadow: '0 8px 32px rgba(229,72,77,0.12), inset 0 1px 0 rgba(255,255,255,0.65)',
            }}
          >
            <span className="text-xl mt-0.5 shrink-0">🚨</span>
            <div className="flex-1 min-w-0">
              <p className="font-black text-sm" style={{ color: '#E5484D' }}>Month-End Rescue Plan ready</p>
              <p className="text-xs mt-0.5" style={{ color: '#9B1C1F' }}>Budget running low — tap for your personalised plan.</p>
            </div>
            <span className="text-xs font-bold px-3 py-1.5 rounded-full shrink-0" style={{ background: '#E5484D', color: 'white' }}>
              See plan
            </span>
          </button>
        )}

        <SmartSwitchBanner />

        {/* ── CATEGORY RAIL ───────────────────────────────── */}
        <div className="rw-fadeup-d1">
          <div className="flex gap-5 overflow-x-auto rw-no-scroll pb-1" role="list" aria-label="Food categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setActiveCategory(cat.id); navigate('explore'); }}
                className="rw-cat-pill"
                role="listitem"
                aria-pressed={activeCategory === cat.id}
              >
                <div className={`rw-cat-img ${activeCategory === cat.id ? 'active' : ''}`}>
                  <img src={cat.img} alt={cat.label} width={72} height={72} loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
                <span className="rw-cat-label">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── BANNER CAROUSEL ─────────────────────────────── */}
        <div className="rw-fadeup-d1"><BannerCarousel /></div>

        {/* ── NEAR YOUR CAMPUS ─────────────────────────────── */}
        <div className="rw-fadeup-d2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="rw-section-title">Near your campus</h2>
            <div className="flex gap-2">
              <button onClick={() => scrollRail(restRef, -1)} className="rw-arrow-btn-white" aria-label="Scroll left"><ChevronLeft size={16} style={{ color: '#1B1B1F' }} strokeWidth={2.5} /></button>
              <button onClick={() => scrollRail(restRef, 1)}  className="rw-arrow-btn" aria-label="Scroll right"><ChevronRight size={16} className="text-white" strokeWidth={2.5} /></button>
            </div>
          </div>
          <div ref={restRef} className="rw-rail">
            {RESTAURANTS.map((r, i) => <RestaurantCard key={i} r={r} onNavigate={navigate} />)}
          </div>
        </div>

        {/* ── FITS YOUR BUDGET ─────────────────────────────── */}
        <div className="rw-fadeup-d2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="rw-section-title">Fits your budget today</h2>
            <div className="flex gap-2">
              <button onClick={() => scrollRail(dishRef, -1)} className="rw-arrow-btn-white" aria-label="Scroll left"><ChevronLeft size={16} style={{ color: '#1B1B1F' }} strokeWidth={2.5} /></button>
              <button onClick={() => scrollRail(dishRef, 1)}  className="rw-arrow-btn" aria-label="Scroll right"><ChevronRight size={16} className="text-white" strokeWidth={2.5} /></button>
            </div>
          </div>
          <div ref={dishRef} className="rw-rail">
            {DISHES.map((dish, i) => <DishCard key={i} dish={dish} todayRemaining={todayRemaining} onNavigate={navigate} />)}
          </div>
        </div>

        {/* ── SERVICE TILES ────────────────────────────────── */}
        <div className="rw-fadeup-d2 space-y-4">
          <h2 className="rw-section-title">What do you need today?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            {/* Food delivery — orange glass */}
            <button
              onClick={() => navigate('planner')}
              className="glass-orange rw-svc-card text-left"
              style={{ border: 'none', minHeight: 320 }}
            >
              <img src={IMGS.svcFood} alt="Food delivery" className="rw-svc-img" width={220} height={220} loading="lazy"
                style={{ width: 220, height: 220, objectFit: 'cover', borderRadius: 16 }} />
              <div className="relative z-10 space-y-2">
                <p className="rw-label" style={{ color: '#9B9B9B' }}>ORDER IN</p>
                <h3 className="rw-h3 uppercase" style={{ color: '#1B1B1F' }}>Food Delivery</h3>
                <p className="text-sm" style={{ color: '#6B6B76' }}>From restaurants nearby</p>
                <span className="rw-pill-success text-xs">✓ Fits your budget</span>
              </div>
              <div className="relative z-10 mt-auto">
                <div className="rw-arrow-btn"><ArrowRight size={18} className="text-white" strokeWidth={2.5} /></div>
              </div>
            </button>

            {/* Groceries — green glass */}
            <button
              onClick={() => navigate('explore')}
              className="glass-green rw-svc-card text-left"
              style={{ border: 'none', minHeight: 320 }}
            >
              <img src={IMGS.svcGrocery} alt="Fresh groceries" className="rw-svc-img" width={210} height={210} loading="lazy"
                style={{ width: 210, height: 210, objectFit: 'cover', borderRadius: 16 }} />
              <div className="relative z-10 space-y-2">
                <p className="rw-label" style={{ color: '#9B9B9B' }}>STOCK UP</p>
                <h3 className="rw-h3 uppercase" style={{ color: '#1B1B1F' }}>Groceries</h3>
                <p className="text-sm" style={{ color: '#6B6B76' }}>Instant staples delivered</p>
                <span className="rw-pill-warning text-xs">⚡ Smart switch option</span>
              </div>
              <div className="relative z-10 mt-auto">
                <div className="rw-arrow-btn"><ArrowRight size={18} className="text-white" strokeWidth={2.5} /></div>
              </div>
            </button>

            {/* Eat out — dark glass over photo */}
            <button
              onClick={() => navigate('explore')}
              className="glass-dark rw-lift text-left"
              style={{ position: 'relative', overflow: 'hidden', minHeight: 320, borderRadius: 24, padding: 0, cursor: 'pointer', border: 'none', display: 'block' }}
            >
              <img src={IMGS.svcDineout} alt="Restaurant dining"
                className="absolute inset-0 w-full h-full"
                loading="lazy"
                style={{ objectFit: 'cover', transition: 'transform 350ms ease' }}
              />
              {/* Dark glass scrim */}
              <div className="absolute inset-0" style={{
                background: 'rgba(10,10,16,0.52)',
                backdropFilter: 'blur(1px)',
                WebkitBackdropFilter: 'blur(1px)',
              }} />
              <div className="relative z-10 flex flex-col justify-end" style={{ padding: 24, minHeight: 320 }}>
                <div className="mt-auto space-y-2">
                  <p className="rw-label" style={{ color: 'rgba(255,255,255,.60)' }}>DINE OUT</p>
                  <h3 className="rw-h3 uppercase text-white">Eat Out</h3>
                  <p className="text-sm text-white/70">Save more with friends</p>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                    style={{ background: 'rgba(27,166,114,.30)', color: '#6EE7B7', border: '1px solid rgba(27,166,114,.30)' }}>
                    👥 Group split
                  </span>
                  <div className="mt-3">
                    <div className="rw-arrow-btn" style={{ background: 'rgba(255,255,255,.18)', border: '1.5px solid rgba(255,255,255,.28)' }}>
                      <ArrowRight size={18} className="text-white" strokeWidth={2.5} />
                    </div>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* ── TREAT FUND — green glass ─────────────────────── */}
        {state.treatFund > 0 && (
          <button
            onClick={() => navigate('wallet')}
            className="glass-green rw-fadeup-d3 w-full flex items-center gap-4 px-6 py-5 text-left rw-lift"
            style={{ border: 'none', borderRadius: 24 }}
          >
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(27,166,114,.20)', border: '1px solid rgba(27,166,114,.25)' }}>
              <span className="text-3xl" aria-hidden="true">🏦</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-black" style={{ color: '#1B1B1F' }}>Treat Fund</p>
              <p className="text-sm mt-0.5" style={{ color: '#1BA672' }}>Saved from unused daily allowances</p>
            </div>
            <div className="text-right shrink-0">
              <p className="rw-money text-2xl font-black" style={{ color: '#1BA672' }}>{formatRupees(state.treatFund)}</p>
              <p className="text-xs" style={{ color: '#1BA672' }}>saved 🎉</p>
            </div>
            <div className="rw-arrow-btn shrink-0" style={{ background: '#1BA672' }}>
              <ArrowRight size={18} className="text-white" strokeWidth={2.5} />
            </div>
          </button>
        )}

        {/* ── WEEKEND DINEOUT — dark band with dark-glass cards ── */}
        <div
          className="rounded-[32px] p-6 md:p-8 space-y-5 rw-fadeup-d3"
          style={{
            background: 'rgba(18,18,24,0.88)',
            backdropFilter: 'blur(24px) saturate(140%)',
            WebkitBackdropFilter: 'blur(24px) saturate(140%)',
            border: '1px solid rgba(255,255,255,.07)',
            boxShadow: '0 24px 64px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.07)',
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="rw-label" style={{ color: '#6B6B76' }}>DINEOUT</p>
              <h2 className="rw-h2 text-white mt-1">Weekend with friends</h2>
            </div>
            <button onClick={() => navigate('explore')} className="rw-btn-ghost text-sm" style={{ padding: '8px 16px', minHeight: 36 }}>
              Explore all
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { img: IMGS.rest1, name: 'The Grand Kitchen', cuisine: 'Continental',  offer: 'Flat 20% off on pre-booking', cost: '₹1200 for 2', rating: 4.8 },
              { img: IMGS.rest2, name: 'Spice Garden',      cuisine: 'North Indian', offer: 'Flat 15% off + free starter',  cost: '₹800 for 2',  rating: 4.5 },
              { img: IMGS.rest3, name: 'Sakura Sushi',      cuisine: 'Japanese',     offer: 'Happy hour: 2 rolls free',     cost: '₹1500 for 2', rating: 4.7 },
            ].map((r, i) => (
              <button
                key={i}
                onClick={() => navigate('explore')}
                className="glass-dark rw-lift text-left"
                style={{ borderRadius: 20, overflow: 'hidden', border: 'none', display: 'block' }}
              >
                <div className="relative overflow-hidden" style={{ height: 140 }}>
                  <img src={r.img} alt={r.name} width={400} height={140} loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 350ms ease' }} />
                  <div className="absolute inset-0 rw-scrim" />
                  <div className="absolute top-2 right-2 rw-rating">★ {r.rating}</div>
                  <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
                    <p className="text-white font-black text-sm truncate">{r.name}</p>
                    <p className="text-white/60 text-xs">{r.cuisine} · {r.cost}</p>
                  </div>
                </div>
                <div className="rw-offer-bar">🎉 {r.offer}</div>
                <div className="px-3 py-2">
                  <p className="text-xs" style={{ color: '#6B6B76' }}>💳 Up to 10% off with bank offers</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── RECENT ORDERS — white glass cards ───────────── */}
        {state.orders.length > 0 && (
          <div className="space-y-4">
            <h2 className="rw-section-title">Recent orders</h2>
            <div className="rw-rail">
              {state.orders.slice(0, 5).map((order) => {
                const statusColor =
                  order.status === 'Delivered' || order.status === 'Completed' ? '#1BA672'
                  : order.status === 'Out for delivery' ? '#FF5200' : '#9B9B9B';
                return (
                  <button
                    key={order.id}
                    onClick={() => navigate('tracking')}
                    className="glass-white flex flex-col justify-between p-4 text-left rw-lift"
                    style={{ borderRadius: 20, width: 164, minHeight: 120, border: 'none', display: 'flex' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl" aria-hidden="true">{order.emoji || '🍛'}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: statusColor + '18', color: statusColor }}>
                        {order.status}
                      </span>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-bold truncate" style={{ color: '#1B1B1F' }}>
                        {order.items?.[0]?.name || 'Order'}
                        {order.items?.length > 1 ? ` +${order.items.length - 1}` : ''}
                      </p>
                      <p className="rw-money text-sm mt-1" style={{ color: '#1B1B1F' }}>
                        {formatRupees(order.total)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── EMPTY STATE — white glass ────────────────────── */}
        {state.orders.length === 0 && (
          <div className="glass-white rw-fadeup-d3 relative overflow-hidden" style={{ border: 'none' }}>
            <img src={IMGS.dish1} alt="" aria-hidden="true" width={600} height={180} loading="lazy"
              style={{ width: '100%', height: 180, objectFit: 'cover', opacity: 0.14, display: 'block' }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
              <p className="font-black text-lg" style={{ color: '#1B1B1F' }}>No orders yet</p>
              <p className="text-sm mt-1" style={{ color: '#6B6B76' }}>Ask the Meal Planner for suggestions</p>
              <button onClick={() => navigate('planner')} className="rw-btn-brand mt-5 text-sm">
                Open Planner 🍽️
              </button>
            </div>
          </div>
        )}

        {/* ── FOOTER ──────────────────────────────────────── */}
        <div className="rounded-[20px] px-6 py-4 flex items-center justify-between" style={{ background: '#1B1B1F' }}>
          <span className="text-lg font-black text-white" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Run<span style={{ color: '#FF5200' }}>way</span>
          </span>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,.40)' }}>AI Food Budget Copilot · v3.0</span>
        </div>

      </div>
    </div>
  );
}
