const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const UNITS = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]

/** 1234567 becomes "1.2M" */
export const short = (n) => compact.format(n)

/** A date becomes "3 weeks ago" */
export function ago(date) {
  const seconds = (Date.now() - new Date(date)) / 1000
  for (const [unit, size] of UNITS) if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit)
  return 'just now'
}
