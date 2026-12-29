export const LABELS = ['paperwork', 'purchase', 'setup', 'people', 'marketing', 'money'] as const
export type Label = (typeof LABELS)[number]

export const LABEL_NAME: Record<Label, string> = {
  paperwork: 'Paperwork', purchase: 'Purchase', setup: 'Setup',
  people: 'People', marketing: 'Marketing', money: 'Money',
}

export interface CheckItem { id: string; text: string; done: boolean }

export interface Card {
  id: string
  /** Handed out by the board in order. Search finds a card by it. */
  no: number
  title: string
  note: string
  label: Label | null
  /** Local calendar date, YYYY-MM-DD. */
  due: string | null
  checklist: CheckItem[]
}

export interface Column {
  id: string
  title: string
  /** Most cards this column should hold at once. */
  limit: number | null
  cardIds: string[]
}

export interface Board {
  title: string
  columns: Column[]
  cards: Record<string, Card>
  nextNo: number
  isSample: boolean
}
