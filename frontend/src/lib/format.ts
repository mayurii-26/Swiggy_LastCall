export function cleanDisplayLabel(value?: string | null): string {
  if (!value) return ''
  return value
    .replace(/\s*\((?:Demo(?:\s+(?:Kitchen|Student|Admin|Partner|Restaurant|Account))?)\)\s*/gi, ' ')
    .replace(/\bDemo\s+(?:Student|Admin|Partner|Restaurant|Account|Kitchen)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatTimeRemaining(isoString: string): { label: string; urgent: boolean } {
  const target = new Date(isoString.endsWith('Z') ? isoString : `${isoString}Z`).getTime()
  const diffMin = Math.round((target - Date.now()) / 60000)

  if (diffMin <= 0) return { label: 'Ending now', urgent: true }
  if (diffMin < 60) return { label: `${diffMin}m left`, urgent: diffMin <= 45 }
  const hrs = Math.floor(diffMin / 60)
  const mins = diffMin % 60
  return { label: `${hrs}h ${mins}m left`, urgent: false }
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString.endsWith('Z') ? isoString : `${isoString}Z`)
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const CATEGORIES = [
  'All',
  'Bowls & Meals',
  'Bakery & Snacks',
  'Combos',
  'Beverages',
  'Desserts',
] as const

export const ZONES = [
  'All',
  'Hostel Ring',
  'Academic Hub',
  'North Block',
  'Sports Complex',
] as const
