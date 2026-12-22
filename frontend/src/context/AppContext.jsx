import { createContext, useContext, useReducer, useEffect } from 'react';
import {
  computeDailyAllowance,
  computeRunwayStatus,
  moneyLeft,
  daysLeft,
  isRescuePlanNeeded,
  isSmartSwitchNeeded,
  treatFundIncrement,
} from '../utils/budget.js';

const STORAGE_KEY = 'runway_app_state_v3';

// ── Default state ─────────────────────────────────────────────────────────────
const DEFAULT_STATE = {
  onboarded: false,
  user: {
    name: 'Rohan',
    monthlyBudget: 4500,
    foodPref: 'both', // 'veg' | 'nonveg' | 'both'
    startDate: new Date().toISOString(),
  },
  dayOfMonth: 1,  // budget period always starts at day 1
  daysInMonth: 30,
  spentSoFar: 0,
  spentToday: 0,
  treatFund: 0,
  orders: [],           // order history
  activeOrder: null,    // order being tracked
  chatMessages: [],     // planner chat history
  currentScreen: 'home', // bottom nav active tab
  toasts: [],
};

// ── Reducer ───────────────────────────────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {
    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        onboarded: true,
        user: { ...action.payload },
        dayOfMonth: 1,  // budget period always starts fresh at day 1
        spentSoFar: 0,
        spentToday: 0,
        treatFund: 0,
        orders: [],
        chatMessages: [],
      };

    case 'SET_SCREEN':
      return { ...state, currentScreen: action.payload };

    case 'PLACE_ORDER': {
      const order = action.payload;
      return {
        ...state,
        spentSoFar: state.spentSoFar + order.total,
        spentToday: state.spentToday + order.total,
        orders: [order, ...state.orders],
        activeOrder: order,
      };
    }

    case 'SET_ACTIVE_ORDER':
      return { ...state, activeOrder: action.payload };

    case 'UPDATE_ORDER_STATUS': {
      const updated = state.orders.map((o) =>
        o.id === action.payload.id ? { ...o, status: action.payload.status } : o
      );
      const activeUpdated =
        state.activeOrder?.id === action.payload.id
          ? { ...state.activeOrder, status: action.payload.status }
          : state.activeOrder;
      return { ...state, orders: updated, activeOrder: activeUpdated };
    }

    case 'ADD_CHAT_MESSAGE':
      return { ...state, chatMessages: [...state.chatMessages, action.payload] };

    case 'CLEAR_CHAT':
      return { ...state, chatMessages: [] };

    case 'NEXT_DAY': {
      const increment = treatFundIncrement(
        computeDailyAllowance(state.user.monthlyBudget, state.spentSoFar, state.dayOfMonth, state.daysInMonth),
        state.spentToday
      );
      return {
        ...state,
        dayOfMonth: Math.min(state.dayOfMonth + 1, state.daysInMonth),
        spentToday: 0,
        treatFund: state.treatFund + increment,
      };
    }

    case 'LOAD_PRESET': {
      const p = action.payload;
      return {
        ...state,
        onboarded: true,
        dayOfMonth: p.dayOfMonth,
        spentSoFar: p.spentSoFar,
        treatFund: p.treatFund,
        spentToday: 0,
        activeOrder: null,
        user: { ...state.user, monthlyBudget: p.monthlyBudget },
      };
    }

    case 'USE_TREAT_FUND': {
      const amount = Math.min(action.payload, state.treatFund);
      return {
        ...state,
        treatFund: state.treatFund - amount,
        spentSoFar: state.spentSoFar + amount,
        spentToday: state.spentToday + amount,
        orders: [
          {
            id: `TREAT${Date.now()}`,
            type: 'treat',
            items: [{ name: 'Treat fund used', price: amount }],
            total: amount,
            status: 'Delivered',
            emoji: '🎉',
          },
          ...state.orders,
        ],
      };
    }

    case 'BORROW_NEXT_MONTH': {
      const amount = 100;
      return {
        ...state,
        spentSoFar: Math.max(0, state.spentSoFar - amount),
        user: {
          ...state.user,
          monthlyBudget: state.user.monthlyBudget - amount, // next month reduced
        },
      };
    }

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };

    case 'RESET':
      return { ...DEFAULT_STATE, dayOfMonth: 1, onboarded: false };

    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] };

    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.payload) };

    default:
      return state;
  }
}

// ── Context ───────────────────────────────────────────────────────────────────
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, DEFAULT_STATE, (initial) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...initial, ...JSON.parse(saved) };
    } catch {}
    return initial;
  });

  // Persist to localStorage on every state change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  // Derived values
  const dailyAllowance = computeDailyAllowance(
    state.user.monthlyBudget,
    state.spentSoFar,
    state.dayOfMonth,
    state.daysInMonth
  );
  const remaining = moneyLeft(state.user.monthlyBudget, state.spentSoFar);
  const dl = daysLeft(state.dayOfMonth, state.daysInMonth);
  const runwayStatus = computeRunwayStatus(
    state.user.monthlyBudget,
    state.spentSoFar,
    state.dayOfMonth,
    state.daysInMonth
  );
  const rescuePlanNeeded = isRescuePlanNeeded(
    state.user.monthlyBudget,
    state.spentSoFar,
    state.dayOfMonth,
    state.daysInMonth
  );
  const smartSwitchNeeded = isSmartSwitchNeeded(dailyAllowance, runwayStatus);
  const todayRemaining = Math.max(0, dailyAllowance - state.spentToday);

  // Actions
  const navigate = (screen) => dispatch({ type: 'SET_SCREEN', payload: screen });

  const notify = (type, text) => {
    const id = Date.now() + Math.floor(Math.random() * 999);
    dispatch({ type: 'ADD_TOAST', payload: { id, type, text } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), 3500);
  };

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        // derived
        dailyAllowance,
        remaining,
        daysLeft: dl,
        runwayStatus,
        rescuePlanNeeded,
        smartSwitchNeeded,
        todayRemaining,
        // helpers
        navigate,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
