import type { ReactNode } from 'react'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-[#EDE8E0] pb-6 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#FC8019]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-2xl font-black tracking-tight text-[#1C1C1C] sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm font-medium text-[#686B76]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
