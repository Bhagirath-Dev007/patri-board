import { useState, type ReactNode } from 'react'
import { columnColor } from '../lib/colors.ts'
import type { Column } from '../lib/types.ts'
import { LENGTH } from '../lib/validate.ts'

interface Props {
  column: Column
  total: number
  filtered: boolean
  canRemove: boolean
  children: ReactNode
  onAdd: (title: string) => void
  onEdit: (patch: { title?: string; limit?: number | null }) => void
  onRemove: () => void
}

export function ColumnView({ column, total, filtered, canRemove, children, onAdd, onEdit, onRemove }: Props) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const over = column.limit !== null && total > column.limit
  const empty = Array.isArray(children) && children.length === 0

  return (
    <section data-column={column.id} aria-labelledby={`c-${column.id}`}
      className={`flex w-[86vw] max-w-96 shrink-0 snap-center flex-col rounded-[1.75rem] p-3 sm:w-72 xl:w-auto xl:max-w-none xl:min-w-64 xl:flex-1 ${columnColor(column)}`}>
      <header className="flex items-start justify-between gap-2 px-2 pt-2">
        <div className="min-w-0">
          <h2 id={`c-${column.id}`} className="text-[1.75rem] leading-none font-semibold tracking-tight wrap-anywhere">{column.title}</h2>
          <p className="mt-2">
            {over
              ? <span className="rounded-full bg-ink px-2.5 py-0.5 text-sm text-white">{total} cards, limit is {column.limit}</span>
              : column.limit === null ? `${total} ${total === 1 ? 'card' : 'cards'}` : `${total} of ${column.limit}`}
          </p>
        </div>
        <button data-tour="column" aria-label={`Edit ${column.title}`} aria-expanded={editing} onClick={() => setEditing(!editing)}
          className="-mt-1.5 grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/60">
          <svg width="18" height="4" viewBox="0 0 18 4" aria-hidden="true"><circle cx="2" cy="2" r="2" /><circle cx="9" cy="2" r="2" /><circle cx="16" cy="2" r="2" /></svg>
        </button>
      </header>

      {editing && (
        <form className="mt-3 space-y-3 rounded-2xl bg-white p-4" onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const name = String(data.get('title')).trim()
          const limit = Number(data.get('limit'))
          onEdit({ ...(name && { title: name }), limit: Number.isInteger(limit) && limit > 0 ? limit : null })
          setEditing(false)
        }}>
          <label className="block">Column name<input name="title" autoFocus required maxLength={LENGTH.column} defaultValue={column.title} className="field-box mt-1 w-full" /></label>
          <label className="block">Most cards at once<input name="limit" type="number" min={1} max={500} placeholder="No limit" defaultValue={column.limit ?? ''} className="field-box mt-1 w-full" /></label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-main">Save</button>
            <button type="button" className="btn" disabled={!canRemove} title={canRemove ? undefined : 'Only an empty column can be deleted, and a board needs two.'} onClick={onRemove}>Delete</button>
          </div>
        </form>
      )}

      <div data-list className="relative flex min-h-24 flex-1 flex-col gap-2 py-4">
        {children}
        {empty && <p className="grid h-24 place-items-center rounded-2xl border-2 border-dashed border-ink/35 px-4 text-center">{filtered && total ? 'No matching cards' : 'Drop a card here'}</p>}
      </div>

      {adding ? (
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          onAdd(title.trim())
          setTitle('')
        }}>
          <input autoFocus aria-label={`New card in ${column.title}`} placeholder="What needs doing?" maxLength={LENGTH.title} value={title}
            className="h-12 min-w-0 flex-1 rounded-full bg-white px-4 placeholder:text-dim" onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setAdding(false)} onBlur={() => !title.trim() && setAdding(false)} />
          <button className="btn-main h-12" onPointerDown={(e) => e.preventDefault()}>Add</button>
        </form>
      ) : (
        <button data-tour="add" className="h-12 w-full rounded-full bg-white/55 font-medium hover:bg-white" onClick={() => setAdding(true)}>Add card<span className="sr-only"> to {column.title}</span></button>
      )}
    </section>
  )
}
