import { columnColor } from '../lib/colors.ts'
import type { Board } from '../lib/types.ts'

/** Where the work sits: one segment per column, as wide as its share of the cards. */
export function Flow({ board }: { board: Board }) {
  const total = Object.keys(board.cards).length
  const last = board.columns.at(-1)!
  return (
    <div>
      <div aria-hidden="true" className="flex h-4 gap-1 overflow-hidden rounded-full bg-mist">
        {total > 0 && board.columns.map((c) => (
          <div key={c.id} className={`basis-0 rounded-full transition-[flex-grow] duration-500 ease-out ${columnColor(c)}`} style={{ flexGrow: c.cardIds.length }} />
        ))}
      </div>
      <p className="mt-2 text-dim">{total ? `${last.cardIds.length} of ${total} cards in ${last.title}` : 'No cards yet. Add the first one below.'}</p>
    </div>
  )
}
