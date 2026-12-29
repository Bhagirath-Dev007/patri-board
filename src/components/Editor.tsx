import { useState } from 'react'
import type { CardPatch } from '../lib/board.ts'
import { LABELS, LABEL_NAME, type Card, type Column, type Label } from '../lib/types.ts'
import { LENGTH } from '../lib/validate.ts'
import { Sheet } from './Sheet.tsx'

interface Props {
  card: Card
  columns: Column[]
  columnId: string
  onSave: (patch: CardPatch, columnId: string) => void
  onRemove: () => void
  onClose: () => void
}

export function Editor({ card, columns, columnId, onSave, onRemove, onClose }: Props) {
  const [title, setTitle] = useState(card.title)
  const [note, setNote] = useState(card.note)
  const [label, setLabel] = useState<Label | null>(card.label)
  const [due, setDue] = useState(card.due ?? '')
  const [column, setColumn] = useState(columnId)
  const [items, setItems] = useState(card.checklist)
  const [item, setItem] = useState('')

  const addItem = () => {
    if (item.trim() && items.length < LENGTH.items) setItems([...items, { id: crypto.randomUUID(), text: item.trim(), done: false }])
    setItem('')
  }

  return (
    <Sheet label="Edit card" onClose={onClose}>
      {(close) => (
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        const left = item.trim() && items.length < LENGTH.items ? [...items, { id: crypto.randomUUID(), text: item.trim(), done: false }] : items
        close(() => onSave({ title: title.trim(), note: note.trim(), label, due: due || null, checklist: left }, column))
      }}>
        <h2 className="text-3xl leading-none font-semibold tracking-tight">Edit card</h2>
        <label className="block">Title<input required maxLength={LENGTH.title} value={title} onChange={(e) => setTitle(e.target.value)} className="field-box mt-1 w-full" /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">Column<select value={column} onChange={(e) => setColumn(e.target.value)} className="field-box mt-1 w-full">
            {columns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label className="block">Label<select value={label ?? ''} onChange={(e) => setLabel((e.target.value || null) as Label | null)} className="field-box mt-1 w-full">
            <option value="">None</option>{LABELS.map((l) => <option key={l} value={l}>{LABEL_NAME[l]}</option>)}</select></label>
          <label className="block">Due date<input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="field-box mt-1 w-full" /></label>
        </div>
        <label className="block">Note<textarea rows={3} maxLength={LENGTH.note} value={note} onChange={(e) => setNote(e.target.value)} className="field-box mt-1 h-auto w-full py-2" /></label>
        <fieldset>
          <legend>Checklist</legend>
          <ul>
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-1">
                <label className="flex min-h-11 flex-1 items-center gap-3 wrap-anywhere">
                  <input type="checkbox" checked={i.done} className="size-5 accent-ink" onChange={() => setItems(items.map((o) => (o === i ? { ...o, done: !o.done } : o)))} />
                  <span className={i.done ? 'text-dim line-through' : ''}>{i.text}</span>
                </label>
                <button type="button" aria-label={`Delete ${i.text}`} className="size-11 text-xl text-dim hover:text-stop" onClick={() => setItems(items.filter((o) => o !== i))}>×</button>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex gap-2">
            <input aria-label="New checklist item" placeholder="Add an item" maxLength={LENGTH.item} value={item} className="field-box flex-1"
              onChange={(e) => setItem(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem() } }} />
            <button type="button" className="btn" onClick={addItem}>Add item</button>
          </div>
        </fieldset>
        <div className="sticky bottom-0 -mx-5 flex flex-wrap gap-2 border-t border-mist bg-white px-5 pt-4 pb-1 sm:static sm:mx-0 sm:px-0">
          <button className="btn-main">Save card</button>
          <button type="button" className="btn" onClick={() => close()}>Cancel</button>
          <button type="button" className="btn text-stop hover:bg-stop sm:ml-auto" onClick={() => close(onRemove)}>Delete card</button>
        </div>
      </form>
      )}
    </Sheet>
  )
}
