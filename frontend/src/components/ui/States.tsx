import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

export function LoadingState({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-2xl border border-[#EDE8E0] bg-white p-10 text-center shadow-sm">
      <div className="relative">
        <div className="h-10 w-10 rounded-full border-[3px] border-[#F3EEE9] border-t-[#FC8019] animate-spin" />
      </div>
      <p className="text-sm font-semibold text-[#686B76]">{label}</p>
    </div>
  )
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-[#EDE8E0] bg-white shadow-sm"
        >
          <div className="aspect-[16/10] w-full skeleton" />
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="h-3 w-28 skeleton" />
              <div className="h-5 w-10 skeleton rounded-md" />
            </div>
            <div className="h-5 w-4/5 skeleton" />
            <div className="h-3 w-full skeleton" />
            <div className="flex items-center justify-between pt-1">
              <div className="h-6 w-20 skeleton" />
              <div className="h-9 w-24 skeleton rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: ReactNode
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9D2C8] bg-white px-6 py-16 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F4F0] text-[#93959F]">
        {icon || <Inbox className="h-7 w-7 stroke-[1.5]" />}
      </div>
      <h3 className="mt-5 font-display text-[17px] font-extrabold text-[#1C1C1C]">{title}</h3>
      <p className="mt-2 max-w-sm text-sm font-medium text-[#686B76]">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

export function ErrorState({
  title = 'Unable to load this section',
  message,
  onRetry,
}: {
  title?: string
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F2C6C2] bg-[#FEF3F2] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#B42318] border border-[#F2C6C2] shadow-sm">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-display text-[17px] font-extrabold text-[#7A271A]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm font-medium text-[#912018]">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          className="mt-5"
        >
          Try again
        </Button>
      )}
    </div>
  )
}
