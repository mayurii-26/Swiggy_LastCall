import type { ReactNode } from 'react'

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
  const toneStyles = {
    neutral: { wrap: 'bg-white border-[#EDE8E0]', iconBg: 'bg-[#F8F4F0] text-[#686B76]', bar: 'bg-[#E9E2D8]' },
    brand:   { wrap: 'bg-white border-[#FCD5B5]', iconBg: 'bg-[#FFF4EA] text-[#FC8019]',  bar: 'bg-[#FC8019]' },
    positive:{ wrap: 'bg-white border-[#BDECD5]', iconBg: 'bg-[#ECFDF3] text-[#0F8A65]',  bar: 'bg-[#0F8A65]' },
    warning: { wrap: 'bg-white border-[#FDE68A]', iconBg: 'bg-[#FFFBEB] text-[#B45309]',  bar: 'bg-[#F59E0B]' },
  }[tone]

  return (
    <div className={`card-lift relative overflow-hidden rounded-2xl border ${toneStyles.wrap} p-5 shadow-sm`}>
      {/* Accent top bar */}
      <div className={`absolute inset-x-0 top-0 h-0.5 ${toneStyles.bar}`} />

      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#93959F]">
          {label}
        </span>
        {icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${toneStyles.iconBg}`}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-3">
        <div className="font-display text-2xl font-black tracking-tight text-[#1C1C1C] tabular-nums sm:text-3xl">
          {value}
        </div>
        {subtext && <p className="mt-1 text-xs font-medium text-[#686B76]">{subtext}</p>}
      </div>
    </div>
  )
}
