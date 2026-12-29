import type { Column, Label } from './types.ts'

const FIXED: Record<string, string> = { todo: 'bg-sky', doing: 'bg-tang', review: 'bg-pink', done: 'bg-lime' }
const EXTRA = ['bg-lilac', 'bg-aqua', 'bg-butter', 'bg-stone']

/** Tied to the column's id, so adding or deleting a column never repaints the others. */
export function columnColor({ id }: Column) {
  let hash = 0
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return FIXED[id] ?? EXTRA[hash % EXTRA.length]
}

export const LABEL_COLOR: Record<Label, string> = {
  paperwork: 'bg-[#7b4fd0]', purchase: 'bg-[#d9601a]', setup: 'bg-[#55616d]',
  people: 'bg-[#0e8791]', marketing: 'bg-[#d02c7c]', money: 'bg-[#17713f]',
}
