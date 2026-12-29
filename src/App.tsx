import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ColumnTabs, goToColumn } from './components/ColumnTabs.tsx'
import { ColumnView } from './components/ColumnView.tsx'
import { Editor } from './components/Editor.tsx'
import { AddSheet } from './components/AddSheet.tsx'
import { BarItem, BottomBar, Icon } from './components/BottomBar.tsx'
import { CardView } from './components/CardView.tsx'
import { Flow } from './components/Flow.tsx'
import { Logo } from './components/Logo.tsx'
import { Sheet } from './components/Sheet.tsx'
import { Tour } from './components/Tour.tsx'
import { burst } from './lib/burst.ts'
import { MAX_CARDS, MAX_COLUMNS, MIN_COLUMNS, apply, columnOf, type Action } from './lib/board.ts'
import { toISO } from './lib/dates.ts'
import { emptyBoard } from './lib/sample.ts'
import { getStore, leaveBoard, shareLink } from './lib/session.ts'
import type { Status } from './lib/store.ts'
import { LABELS, LABEL_NAME, type Card, type Label } from './lib/types.ts'
import { useDrag } from './lib/useDrag.ts'

const STATUS: Record<Status, string> = {
  saved: 'Saved', saving: 'Saving', offline: 'Offline. Changes are kept on this device.', missing: 'Not found',
}
const POLL = 5000

const TOURED = 'patri:toured'

export default function App({ onHome }: { onHome: () => void }) {
  const store = getStore()
  const { ready, board, canUndo, canRedo, status } = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const [query, setQuery] = useState('')
  const [label, setLabel] = useState<Label | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [tour, setTour] = useState(() => !localStorage.getItem(TOURED))
  const [sheet, setSheet] = useState<'add' | 'find' | 'more' | null>(null)
  const [active, setActive] = useState('')
  const [message, setMessage] = useState('')
  const today = toISO(new Date())

  useEffect(() => {
    const check = () => { if (!document.hidden) void store.sync() }
    check()
    const timer = setInterval(check, POLL)
    addEventListener('online', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      removeEventListener('online', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [store])

  // Messages step aside after a while, so they never stay on top of the board on a phone.
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 6000)
    return () => clearTimeout(timer)
  }, [message])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (c: Card) =>
      (!label || c.label === label) &&
      (!q || c.title.toLowerCase().includes(q) || c.note.toLowerCase().includes(q) || String(c.no) === q)
  }, [query, label])
  const visible = useMemo(() => board.columns.map((c) => ({
    columnId: c.id, title: c.title, ids: c.cardIds.filter((id) => shown(board.cards[id])),
  })), [board, shown])

  const drag = useDrag({
    visible,
    onDrop: ({ id, columnId, beforeId }) => {
      const finished = columnId === board.columns.at(-1)!.id && columnOf(board, id)?.id !== columnId
      store.act({ type: 'move', id, columnId, beforeId })
      if (finished) setTimeout(() => {
        const el = document.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(id)}"]`)
        if (el) burst(el)
      }, 230)
    },
    onActive: (active) => { store.paused = active },
    announce: setMessage,
  })
  const act = (action: Action) => { drag.snap(); store.act(action) }
  const step = (kind: 'undo' | 'redo') => { drag.snap(); store[kind]() }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).closest('input, textarea, select, dialog')) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      e.preventDefault()
      step(key === 'y' || e.shiftKey ? 'redo' : 'undo')
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  if (!ready) {
    if (status === 'saving') return <p role="status" className="grid min-h-dvh place-items-center text-xl">Opening the board</p>
    const missing = status === 'missing'
    return (
      <main className="mx-auto max-w-xl px-5 py-24">
        <h1 className="text-5xl font-bold tracking-tight">{missing ? 'No board at this link' : 'The board did not load'}</h1>
        <p className="mt-3">{missing ? 'The link may be incomplete. Ask the person who sent it to copy it again.' : 'Check your internet connection. It will open as soon as you are back online.'}</p>
        <button className="btn-main mt-6" onClick={leaveBoard}>Open my own board</button>
      </main>
    )
  }

  // While a card is being dragged, show the board as it would look after the drop.
  const preview = drag.target ? apply(board, { type: 'move', ...drag.target }) : board
  const open = openId ? board.cards[openId] : undefined
  const openColumn = open && columnOf(board, open.id)!.id
  const last = board.columns.at(-1)!.id
  const filtered = !!(query.trim() || label)

  const activeId = board.columns.some((c) => c.id === active) ? active : board.columns[0].id

  const addCard = (columnId: string, title: string) => {
    if (Object.keys(board.cards).length >= MAX_CARDS) return setMessage(`This board is full at ${MAX_CARDS} cards. Delete some finished ones first.`)
    act({ type: 'add', id: crypto.randomUUID(), columnId, title })
    setQuery('')
    setLabel(null)
  }
  const addColumn = () => {
    const id = crypto.randomUUID()
    act({ type: 'addColumn', id, title: 'New column' })
    requestAnimationFrame(() => goToColumn(id))
  }
  const clearExample = () => {
    act({ type: 'replace', board: emptyBoard() })
    setMessage('Empty board ready. Undo brings the example back.')
  }

  const search = (
    <>
      <input type="search" aria-label="Search cards" placeholder="Search cards" value={query} onChange={(e) => setQuery(e.target.value)} className="field flex-1 sm:w-40 lg:w-60" />
      <select aria-label="Filter by label" value={label ?? ''} onChange={(e) => setLabel((e.target.value || null) as Label | null)} className="field">
        <option value="">All labels</option>
        {LABELS.map((l) => <option key={l} value={l}>{LABEL_NAME[l]}</option>)}
      </select>
    </>
  )

  const share = async () => {
    setMessage('Copying the link')
    try {
      // Safari only allows copying straight from the tap, so hand it a promise instead of waiting first.
      const text = store.publish().then(() => new Blob([shareLink()], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
      setMessage('Link copied. Anyone who has it can see and change this board.')
    } catch {
      setMessage('The link was not copied. Check your connection and clipboard permission, then try again.')
    }
  }

  return (
    <div className="flex min-h-dvh flex-col pb-8 max-sm:pb-[calc(6.500rem+env(safe-area-inset-bottom))]">
      <p id="card-help" hidden>Press Enter to open. Press Space to pick up and move with the arrow keys.</p>
      <header className="mx-auto flex w-full max-w-[100rem] items-center gap-2 px-4 py-4 sm:px-8">
        <button aria-label="Patri home page" className="mr-auto rounded-full" onClick={onHome}><Logo /></button>
        <span role="status" className="mr-2 text-right text-sm text-dim">{STATUS[status]}</span>
        <button className="btn px-4 max-sm:hidden" onClick={() => setTour(true)}>Tour</button>
        <button data-tour="share" className="btn-main max-sm:hidden" onClick={() => void share()}>Share</button>
      </header>

      <main className="flex flex-1 flex-col">
        <div className="mx-auto w-full max-w-[100rem] px-4 pt-4 sm:px-8 sm:pt-8">
          <h1 className="sr-only">{board.title}</h1>
          <input key={board.title} aria-label="Board name" defaultValue={board.title} maxLength={60}
            className="-mx-3 w-[calc(100%+1.5rem)] rounded-2xl px-3 py-1 font-display text-[clamp(2.4rem,7vw,6rem)] leading-none font-bold tracking-[-0.04em] text-ellipsis hover:bg-mist focus:bg-mist"
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onBlur={(e) => {
              const title = e.target.value.trim()
              if (!title) e.target.value = board.title
              else if (title !== board.title) act({ type: 'rename', title })
            }} />
          <div className="mt-4"><Flow board={preview} /></div>

          <div className="mt-6 flex flex-wrap gap-2 max-sm:hidden">
            <div data-tour="find" className="flex gap-2">{search}</div>
            <div data-tour="undo" className="flex gap-2">
              <button className="btn px-4" disabled={!canUndo} onClick={() => step('undo')}>Undo</button>
              <button className="btn px-4" disabled={!canRedo} onClick={() => step('redo')}>Redo</button>
            </div>
            <div className="ml-auto flex gap-2">
              <button className="btn px-4" disabled={board.columns.length >= MAX_COLUMNS} onClick={addColumn}>Add column</button>
              {board.isSample && <button className="btn px-4" onClick={clearExample}>Clear example</button>}
            </div>
          </div>
          <p role="status" className={`mt-2 min-h-6 text-dim max-sm:fixed max-sm:inset-x-3 max-sm:bottom-[calc(6.500rem+env(safe-area-inset-bottom))] max-sm:z-30 max-sm:mx-auto max-sm:w-fit max-sm:rounded-2xl max-sm:bg-ink max-sm:px-4 max-sm:py-3 max-sm:text-white ${message ? '' : 'max-sm:sr-only'}`}>{message}</p>
        </div>

        <ColumnTabs columns={preview.columns} active={activeId} onActive={setActive} />
        <div data-board className={`relative mx-auto flex w-full max-w-[100rem] flex-1 items-stretch gap-3 overflow-x-auto px-4 pt-1 pb-4 sm:px-8 ${drag.target ? '' : 'snap-x snap-mandatory sm:snap-proximity [scrollbar-width:none] sm:[scrollbar-width:auto]'}`}>
          {preview.columns.map((c) => (
            <ColumnView key={c.id} column={c} total={c.cardIds.length} filtered={filtered}
              canRemove={!c.cardIds.length && board.columns.length > MIN_COLUMNS}
              onAdd={(title) => addCard(c.id, title)}
              onEdit={(patch) => act({ type: 'editColumn', id: c.id, patch })}
              onRemove={() => act({ type: 'removeColumn', id: c.id })}>
              {c.cardIds.filter((id) => shown(preview.cards[id])).map((id) => (
                <CardView key={id} card={preview.cards[id]} today={today} finished={c.id === last}
                  hidden={drag.hiddenId === id} carried={drag.carriedId === id}
                  onOpen={() => { if (!drag.wasDrag()) setOpenId(id) }}
                  onLift={() => drag.liftWithKeyboard(id)}
                  onPointerDown={(e) => drag.onPointerDown(e, id)} />
              ))}
            </ColumnView>
          ))}
        </div>
      </main>

      <BottomBar label="Board menu" hidden={drag.target !== null}>
        <BarItem data-tour="find" icon="find" label="Find" badge={filtered} onClick={() => setSheet('find')} />
        <BarItem data-tour="undo" icon="undo" label="Undo" disabled={!canUndo} onClick={() => step('undo')} />
        <button aria-label="Add a card" onClick={() => setSheet('add')} className="grid size-16 shrink-0 place-items-center rounded-3xl bg-lime text-ink transition-transform active:scale-90"><Icon name="add" /></button>
        <BarItem data-tour="share" icon="share" label="Share" onClick={() => void share()} />
        <BarItem icon="more" label="More" onClick={() => setSheet('more')} />
      </BottomBar>

      {sheet === 'add' && <AddSheet columns={board.columns} initial={activeId} onClose={() => setSheet(null)}
        onAdd={(columnId, title) => { addCard(columnId, title); requestAnimationFrame(() => goToColumn(columnId)) }} />}
      {sheet === 'find' && (
        <Sheet label="Find a card" onClose={() => setSheet(null)}>
          {(close) => (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); close() }}>
              <h2 className="text-3xl leading-none font-semibold tracking-tight">Find a card</h2>
              <div className="flex flex-wrap gap-2">{search}</div>
              <p role="status" className="text-dim">{visible.reduce((n, c) => n + c.ids.length, 0)} of {Object.keys(board.cards).length} cards match</p>
              <div className="flex gap-2">
                <button className="btn-main h-14 flex-1 text-lg">Show cards</button>
                <button type="button" className="btn h-14" disabled={!filtered} onClick={() => { setQuery(''); setLabel(null) }}>Clear</button>
              </div>
            </form>
          )}
        </Sheet>
      )}
      {sheet === 'more' && (
        <Sheet label="More options" onClose={() => setSheet(null)}>
          {(close) => (
            <div className="grid gap-2">
              <button className="btn h-14 justify-start text-lg" disabled={!canRedo} onClick={() => step('redo')}>Redo</button>
              <button className="btn h-14 justify-start text-lg" disabled={board.columns.length >= MAX_COLUMNS} onClick={() => close(addColumn)}>Add column</button>
              {board.isSample && <button className="btn h-14 justify-start text-lg" onClick={() => close(clearExample)}>Clear example</button>}
              <button className="btn h-14 justify-start text-lg" onClick={() => close(() => setTour(true))}>Take the tour</button>
              <button className="btn h-14 justify-start text-lg" onClick={() => close(onHome)}>Go to the home page</button>
            </div>
          )}
        </Sheet>
      )}
      {tour && <Tour onClose={() => { localStorage.setItem(TOURED, '1'); setTour(false) }} />}
      {open && (
        <Editor key={open.id} card={open} columns={board.columns} columnId={openColumn!}
          onClose={() => setOpenId(null)}
          onSave={(patch, columnId) => {
            act({ type: 'edit', id: open.id, patch })
            if (columnId !== openColumn) act({ type: 'move', id: open.id, columnId, beforeId: null })
          }}
          onRemove={() => { act({ type: 'remove', id: open.id }); setMessage(`Deleted the card. Undo brings it back.`) }} />
      )}
    </div>
  )
}
