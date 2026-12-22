/** Green dot-in-square (veg) or red triangle-in-square (non-veg) — mandatory on every dish */
export function VegMark({ veg }) {
  if (veg) {
    return (
      <span className="veg-mark shrink-0">
        <span className="block w-2 h-2 rounded-full bg-[#48C479]" />
      </span>
    );
  }
  return (
    <span className="nonveg-mark shrink-0">
      {/* upward triangle */}
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <polygon points="4,1 7,7 1,7" fill="#E84A4A" />
      </svg>
    </span>
  );
}
