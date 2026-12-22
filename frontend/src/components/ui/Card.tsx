import type { ReactNode } from 'react'

export function Card({
  children,
  className = '',
  padding = 'md',
}: {
  children: ReactNode
  className?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
}) {
  const pad =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-7'
          : 'p-5'
  return (
    <div
      className={`rounded-2xl border border-[#EDE8E0] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.05)] ${pad} ${className}`}
    >
      {children}
    </div>
  )
}
