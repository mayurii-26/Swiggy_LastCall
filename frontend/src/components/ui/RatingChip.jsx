/** Green / amber / red pill with star glyph — the most-scanned element on a card */
export function RatingChip({ rating, size = 'sm' }) {
  const r = Number(rating) || 0;
  const bg = r >= 4.0 ? '#48C479' : r >= 3.0 ? '#DB7C38' : '#E84A4A';
  const textSize = size === 'sm' ? 'text-[11px]' : 'text-xs';

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${textSize} font-bold text-white rounded px-1.5 py-0.5 tabular-nums`}
      style={{ backgroundColor: bg, borderRadius: 6 }}
    >
      {/* star */}
      <svg width="9" height="9" viewBox="0 0 10 10" fill="white">
        <polygon points="5,1 6.2,3.8 9.5,3.8 6.9,5.9 7.9,9 5,7.1 2.1,9 3.1,5.9 0.5,3.8 3.8,3.8" />
      </svg>
      {r.toFixed(1)}
    </span>
  );
}
