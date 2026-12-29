import { useEffect, useRef } from 'react'
import { columnColor } from '../lib/colors.ts'
import type { Column } from '../lib/types.ts'

export const goToColumn = (id: string) => {
  const board = document.querySelector<HTMLElement>('[data-board]')
  const column = board?.querySelector<HTMLElement>(`[data-column="${CSS.escape(id)}"]`)
  if (!board || !column) return
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
  board.scrollTo({ left: column.offsetLeft - (board.clientWidth - column.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' })
}

/** Phones show one column at a time. These tabs say which one, and jump between them. */
export function ColumnTabs({ columns, active, onActive }: { columns: Column[]; active: string; onActive: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const board = document.querySelector<HTMLElement>('[data-board]')!
    const update = () => {
      const middle = board.scrollLeft + board.clientWidth / 2
      const at = [...board.querySelectorAll<HTMLElement>('[data-column]')].find((c) => c.offsetLeft + c.offsetWidth + 12 > middle)
      if (at) onActive(at.dataset.column!)
    }
    board.addEventListener('scroll', update, { passive: true })
    return () => board.removeEventListener('scroll', update)
  }, [onActive])

  useEffect(() => {
    const el = row.current!
    const tab = el.querySelector<HTMLElement>('[aria-current]')
    if (tab) el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' })
  }, [active])

  return (
    <div ref={row} role="group" aria-label="Columns" className="sticky top-0 z-20 flex gap-1.5 overflow-x-auto bg-white px-4 py-2 [scrollbar-width:none] sm:hidden">
      {columns.map((c) => (
        <button key={c.id} aria-current={c.id === active || undefined} onClick={() => goToColumn(c.id)}
          className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium transition-colors ${c.id === active ? columnColor(c) : 'bg-mist'}`}>
          {c.title}<span className={c.id === active ? '' : 'text-dim'}>{c.cardIds.length}</span>
        </button>
      ))}
    </div>
  )
}
