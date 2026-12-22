// ============================================================
// Budget calculation utilities for Runway
// All pure functions — no side effects
// ============================================================

/**
 * Compute today's remaining daily allowance.
 * Step 2: same formula, fed with real spend data from Swiggy order history.
 *
 * @param {number} monthlyBudget
 * @param {number} spentSoFar  — total spent this month so far
 * @param {number} dayOfMonth  — 1-based current day
 * @param {number} daysInMonth — total days in the month (default 30)
 * @returns {number} daily allowance (rupees)
 */
export function computeDailyAllowance(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30) {
  const daysLeft = Math.max(1, daysInMonth - dayOfMonth + 1);
  const moneyLeft = Math.max(0, monthlyBudget - spentSoFar);
  return Math.floor(moneyLeft / daysLeft);
}

/**
 * Compute remaining money left this month.
 */
export function moneyLeft(monthlyBudget, spentSoFar) {
  return Math.max(0, monthlyBudget - spentSoFar);
}

/**
 * Compute days left in the month.
 */
export function daysLeft(dayOfMonth, daysInMonth = 30) {
  return Math.max(1, daysInMonth - dayOfMonth + 1);
}

/**
 * Runway status: compare actual cumulative spend vs planned cumulative spend.
 * Returns { status: 'ahead'|'on-track'|'behind', days: number, label: string }
 *
 * Planned spend by day N = (N / daysInMonth) * monthlyBudget
 */
export function computeRunwayStatus(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30) {
  const plannedByNow = (dayOfMonth / daysInMonth) * monthlyBudget;
  const diff = plannedByNow - spentSoFar; // positive = spent less than planned
  // 1 "day" of budget = monthlyBudget / daysInMonth
  const dailyRate = monthlyBudget / daysInMonth;
  const daysDiff = Math.round(Math.abs(diff) / dailyRate);

  if (diff > dailyRate * 0.5) {
    return { status: 'ahead', days: daysDiff, label: `${daysDiff} day${daysDiff !== 1 ? 's' : ''} ahead` };
  } else if (diff < -dailyRate * 0.5) {
    return { status: 'behind', days: daysDiff, label: `${daysDiff} day${daysDiff !== 1 ? 's' : ''} behind` };
  } else {
    return { status: 'on-track', days: 0, label: 'On track' };
  }
}

/**
 * Runway meter value: 0–100 percentage.
 * 50 = exactly on track. >50 = ahead, <50 = behind.
 */
export function runwayMeterPercent(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30) {
  const plannedByNow = (dayOfMonth / daysInMonth) * monthlyBudget;
  if (plannedByNow === 0) return 50;
  // ratio of planned spend vs actual; clamp 0–100
  const ratio = spentSoFar / plannedByNow;
  // ratio < 1 means spending less = ahead → higher bar
  const pct = Math.round((1 - (ratio - 1)) * 50); // 50 when ratio=1
  return Math.min(100, Math.max(0, pct));
}

/**
 * Treat fund: unspent allowance from yesterday added to treat fund.
 * Call at "end of day" simulation.
 * @param {number} allowance today's allowance
 * @param {number} spentToday amount spent today
 * @returns {number} amount to add to treat fund (0 if overspent)
 */
export function treatFundIncrement(allowance, spentToday) {
  return Math.max(0, allowance - spentToday);
}

/**
 * Rescue plan trigger: true when daily run-rate < Rs60/day.
 */
export function isRescuePlanNeeded(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30) {
  const remaining = moneyLeft(monthlyBudget, spentSoFar);
  const dl = daysLeft(dayOfMonth, daysInMonth);
  return remaining / dl < 60;
}

/**
 * Smart Switch trigger: show Instamart suggestion when daily allowance < Rs100
 * or runway is behind.
 */
export function isSmartSwitchNeeded(dailyAllowance, runwayStatus) {
  return dailyAllowance < 100 || runwayStatus.status === 'behind';
}

/**
 * Generate a rescue plan given remaining budget.
 * Returns { groceryBudget, mealBudget, groceries, meals }
 * Step 2: groceries/meals will be fetched from Instamart MCP and Food MCP.
 */
export function generateRescuePlan(moneyLeftAmount, daysLeftCount) {
  const dailyCap = Math.floor(moneyLeftAmount / daysLeftCount);
  // 60% groceries, 40% hot meals
  const groceryBudget = Math.floor(moneyLeftAmount * 0.6);
  const mealBudget = moneyLeftAmount - groceryBudget;
  return { dailyCap, groceryBudget, mealBudget };
}

/**
 * Format rupees with ₹ symbol.
 */
export function formatRupees(amount) {
  return `₹${Math.round(amount)}`;
}

/**
 * Percent of monthly budget spent.
 */
export function spentPercent(monthlyBudget, spentSoFar) {
  return Math.min(100, Math.round((spentSoFar / monthlyBudget) * 100));
}

/**
 * Generate weekly spend data for charts.
 * Returns array of 7 items: { day, spent, allowance }
 */
export function generateWeeklyData(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30) {
  const dailyAllowance = monthlyBudget / daysInMonth;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  // Simulate realistic daily spends around the daily allowance
  const baseSpend = spentSoFar / dayOfMonth;
  return days.map((day, i) => {
    // vary spend realistically
    const multipliers = [0.85, 0.95, 1.1, 0.75, 1.3, 1.6, 0.9];
    const spent = i < dayOfMonth % 7
      ? Math.round(baseSpend * multipliers[i])
      : null;
    return { day, spent, allowance: Math.round(dailyAllowance) };
  });
}
