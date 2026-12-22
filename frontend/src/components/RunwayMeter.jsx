import { useEffect, useState } from 'react';
import { runwayMeterPercent } from '../utils/budget.js';

export function RunwayMeter({ monthlyBudget, spentSoFar, dayOfMonth, daysInMonth = 30, status }) {
  const target = runwayMeterPercent(monthlyBudget, spentSoFar, dayOfMonth, daysInMonth);
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDisplayed(target), 150);
    return () => clearTimeout(t);
  }, [target]);

  const isAhead   = status === 'ahead';
  const isBehind  = status === 'behind';

  const trackColor = isAhead  ? '#DFF6EA'
                   : isBehind ? '#FDE7E8'
                   : '#FFF1D6';

  const fillColor  = isAhead  ? 'linear-gradient(90deg,#1BA672,#34D399)'
                   : isBehind ? 'linear-gradient(90deg,#E5484D,#F87171)'
                   : 'linear-gradient(90deg,#F5A524,#FBBF24)';

  const labels = ['Behind', 'On Track', 'Ahead'];

  return (
    <div className="space-y-2">
      {/* Label row */}
      <div className="flex justify-between text-xs font-semibold" style={{ color: '#9B9B9B' }}>
        {labels.map((l) => <span key={l}>{l}</span>)}
      </div>

      {/* Track */}
      <div
        className="relative h-3 rounded-full overflow-hidden"
        style={{ background: trackColor }}
      >
        {/* Centre tick */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-full"
          style={{ background: 'rgba(0,0,0,.12)', zIndex: 1 }}
        />
        {/* Fill bar */}
        <div
          className="absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${displayed}%`, background: fillColor }}
        />
        {/* Animated marker dot */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-md border-2 transition-all duration-700 ease-out"
          style={{
            left: `calc(${displayed}% - 8px)`,
            borderColor: isAhead ? '#1BA672' : isBehind ? '#E5484D' : '#F5A524',
            zIndex: 2,
          }}
        />
      </div>
    </div>
  );
}
