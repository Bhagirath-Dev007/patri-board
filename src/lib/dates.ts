const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const local = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const isISODate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(local(s)) === s

export function addDays(iso: string, days: number) {
  const d = local(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

export function dueText(due: string, today: string): { text: string; tone: 'late' | 'soon' | 'later' } {
  const days = Math.round((local(due).getTime() - local(today).getTime()) / 86_400_000)
  if (days < 0) return { text: `${-days} ${days === -1 ? 'day' : 'days'} late`, tone: 'late' }
  if (days === 0) return { text: 'Due today', tone: 'soon' }
  if (days === 1) return { text: 'Due tomorrow', tone: 'soon' }
  return { text: `Due ${local(due).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, tone: 'later' }
}
