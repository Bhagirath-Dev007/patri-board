import type { Board, Card } from './types.ts'

export const MAX_CARDS = 500
export const MAX_COLUMNS = 8
export const MIN_COLUMNS = 2

export type CardPatch = Partial<Pick<Card, 'title' | 'note' | 'label' | 'due' | 'checklist'>>

export type Action =
  | { type: 'add'; id: string; columnId: string; title: string }
  | { type: 'edit'; id: string; patch: CardPatch }
  /** Puts the card in front of `beforeId`, or last when it is null or no longer in that column. */
  | { type: 'move'; id: string; columnId: string; beforeId: string | null }
  | { type: 'remove'; id: string }
  | { type: 'addColumn'; id: string; title: string }
  | { type: 'editColumn'; id: string; patch: { title?: string; limit?: number | null } }
  | { type: 'removeColumn'; id: string }
  | { type: 'rename'; title: string }
  | { type: 'replace'; board: Board }

export const columnOf = (board: Board, cardId: string) =>
  board.columns.find((c) => c.cardIds.includes(cardId))

/**
 * Pure and tolerant: an action that no longer makes sense returns the same board.
 * That is what lets unsaved actions be replayed on top of someone else's changes.
 */
export function apply(board: Board, a: Action): Board {
  switch (a.type) {
    case 'add': {
      const column = board.columns.find((c) => c.id === a.columnId)
      if (!column || board.cards[a.id] || Object.keys(board.cards).length >= MAX_CARDS) return board
      const card: Card = { id: a.id, no: board.nextNo, title: a.title, note: '', label: null, due: null, checklist: [] }
      return {
        ...board,
        nextNo: board.nextNo + 1,
        cards: { ...board.cards, [a.id]: card },
        columns: board.columns.map((c) => (c === column ? { ...c, cardIds: [...c.cardIds, a.id] } : c)),
      }
    }
    case 'edit': {
      const card = board.cards[a.id]
      return card ? { ...board, cards: { ...board.cards, [a.id]: { ...card, ...a.patch } } } : board
    }
    case 'move': {
      const from = columnOf(board, a.id)
      const to = board.columns.find((c) => c.id === a.columnId)
      if (!from || !to || a.beforeId === a.id) return board
      const ids = to.cardIds.filter((id) => id !== a.id)
      const at = a.beforeId ? ids.indexOf(a.beforeId) : -1
      ids.splice(at < 0 ? ids.length : at, 0, a.id)
      if (from === to && ids.every((id, i) => id === from.cardIds[i])) return board
      return {
        ...board,
        columns: board.columns.map((c) =>
          c === to ? { ...c, cardIds: ids }
          : c === from ? { ...c, cardIds: c.cardIds.filter((id) => id !== a.id) }
          : c),
      }
    }
    case 'remove': {
      if (!board.cards[a.id]) return board
      const { [a.id]: _gone, ...cards } = board.cards
      return {
        ...board, cards,
        columns: board.columns.map((c) =>
          c.cardIds.includes(a.id) ? { ...c, cardIds: c.cardIds.filter((id) => id !== a.id) } : c),
      }
    }
    case 'addColumn':
      if (board.columns.length >= MAX_COLUMNS || board.columns.some((c) => c.id === a.id)) return board
      // The last column means "done", so a new one goes just before it.
      return { ...board, columns: board.columns.toSpliced(-1, 0, { id: a.id, title: a.title, limit: null, cardIds: [] }) }
    case 'editColumn':
      return board.columns.some((c) => c.id === a.id)
        ? { ...board, columns: board.columns.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) }
        : board
    case 'removeColumn': {
      const column = board.columns.find((c) => c.id === a.id)
      if (!column || column.cardIds.length || board.columns.length <= MIN_COLUMNS) return board
      return { ...board, columns: board.columns.filter((c) => c !== column) }
    }
    case 'rename':
      return { ...board, title: a.title }
    case 'replace':
      return a.board
  }
}

/** How far the whole board has travelled: 0 when everything is in the first column, 1 when all is done. */
export function progress(board: Board): number {
  const last = board.columns.length - 1
  let cards = 0
  let steps = 0
  board.columns.forEach((c, i) => {
    cards += c.cardIds.length
    steps += c.cardIds.length * i
  })
  return cards ? steps / (cards * last) : 0
}
