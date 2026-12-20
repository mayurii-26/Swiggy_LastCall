import type { ReactNode } from 'react'
import { Card } from './Card'

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = 'neutral',
}: {
  label: string
  value: string | number
  subtext?: string
  icon?: ReactNode
  tone?: 'neutral' | 'brand' | 'positive' | 'warning'
}) {
  const iconTone = {
    neutral: 'bg-[#F3F0EB] text-[#5E5A54]',
    brand: 'bg-[#FFF4EA] text-[#FC8019]',
    positive: 'bg-[#ECFDF3] text-[#15803D]',
    warning: 'bg-[#FFFBEB] text-[#B45309]',
  }[tone]

  return (
    <Card padding="md" className="flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#8A847C]">
          {label}
        </span>
        {icon && (
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
            {icon}
          </div>
        )}
      </div>
      <div>
        <div className="font-display text-2xl font-bold tracking-tight text-[#1F1D1A] tabular-nums sm:text-[28px]">
          {value}
        </div>
        {subtext && <p className="mt-1 text-xs font-medium text-[#5E5A54]">{subtext}</p>}
      </div>
    </Card>
  )
}
