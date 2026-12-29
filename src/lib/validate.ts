import { MAX_CARDS, MAX_COLUMNS, MIN_COLUMNS } from './board.ts'
import { isISODate } from './dates.ts'
import { LABELS, type Board, type Card, type CheckItem, type Column } from './types.ts'

export const LENGTH = { title: 140, note: 2000, column: 30, item: 140, items: 30 }

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, max: number, min = 0): v is string =>
  typeof v === 'string' && v.length <= max && v.trim().length >= min
// Ids become object keys, so keep out "__proto__" and friends.
const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,64}$/i.test(v)

function parseCard(v: unknown): Card | null {
  if (!isObj(v)) return null
  const { id, no, title, note, label, due, checklist } = v
  if (!isId(id) || !Number.isSafeInteger(no) || !text(title, LENGTH.title, 1) || !text(note, LENGTH.note)) return null
  if (label !== null && !LABELS.includes(label as never)) return null
  if (due !== null && !isISODate(due)) return null
  if (!Array.isArray(checklist) || checklist.length > LENGTH.items) return null
  const items: CheckItem[] = []
  for (const i of checklist) {
    if (!isObj(i) || !isId(i.id) || !text(i.text, LENGTH.item, 1) || typeof i.done !== 'boolean') return null
    items.push({ id: i.id, text: i.text, done: i.done })
  }
  return { id, no: no as number, title, note, label: label as Card['label'], due, checklist: items }
}

/** Used by the browser and the Node function. Also checks every card sits in exactly one column. */
export function parseBoard(v: unknown): Board | null {
  if (!isObj(v) || !text(v.title, LENGTH.column * 2, 1) || typeof v.isSample !== 'boolean') return null
  if (!Number.isSafeInteger(v.nextNo) || !isObj(v.cards) || !Array.isArray(v.columns)) return null
  if (v.columns.length < MIN_COLUMNS || v.columns.length > MAX_COLUMNS) return null

  const cards: Board['cards'] = {}
  const entries = Object.entries(v.cards)
  if (entries.length > MAX_CARDS) return null
  for (const [key, value] of entries) {
    const card = parseCard(value)
    if (!card || card.id !== key) return null
    cards[key] = card
  }
  const unplaced = new Set(Object.keys(cards))
  const columns: Column[] = []
  for (const c of v.columns) {
    if (!isObj(c) || !isId(c.id) || !text(c.title, LENGTH.column, 1) || !Array.isArray(c.cardIds)) return null
    if (c.limit !== null && !(Number.isSafeInteger(c.limit) && (c.limit as number) > 0)) return null
    if (columns.some((other) => other.id === c.id)) return null
    for (const id of c.cardIds) if (!unplaced.delete(id)) return null
    columns.push({ id: c.id, title: c.title, limit: c.limit as number | null, cardIds: [...c.cardIds] })
  }
  if (unplaced.size) return null
  return { title: v.title, columns, cards, nextNo: v.nextNo as number, isSample: v.isSample }
}
