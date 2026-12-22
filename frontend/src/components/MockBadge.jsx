/**
 * MockBadge — small floating badge shown when the screen is using mock data
 * instead of live Swiggy responses. Disappears once connected.
 */
export function MockBadge({ source }) {
  if (source !== 'mock') return null;
  return (
    <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 border border-amber-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
      🟡 Demo data
    </span>
  );
}
