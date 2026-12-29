import { useState } from 'react'
import type { Column } from '../lib/types.ts'
import { LENGTH } from '../lib/validate.ts'
import { Sheet } from './Sheet.tsx'

export function AddSheet({ columns, initial, onAdd, onClose }: { columns: Column[]; initial: string; onAdd: (columnId: string, title: string) => void; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [column, setColumn] = useState(initial)
  return (
    <Sheet label="Add a card" onClose={onClose}>
      {(close) => (
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault()
          if (title.trim()) close(() => onAdd(column, title.trim()))
        }}>
          <h2 className="text-3xl leading-none font-semibold tracking-tight">Add a card</h2>
          <input autoFocus aria-label="Card title" placeholder="What needs doing?" enterKeyHint="done" maxLength={LENGTH.title} value={title}
            onChange={(e) => setTitle(e.target.value)} className="field-box h-14 w-full text-lg" />
          <label className="block">Column<select value={column} onChange={(e) => setColumn(e.target.value)} className="field-box mt-1 w-full">
            {columns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <button className="btn-main h-14 w-full text-lg" disabled={!title.trim()}>Add card</button>
        </form>
      )}
    </Sheet>
  )
}
