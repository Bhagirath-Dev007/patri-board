import { apply, type Action } from './board.ts'
import type { Board } from './types.ts'
import { parseBoard } from './validate.ts'

export type Status = 'saved' | 'saving' | 'offline' | 'missing'

export interface Snapshot {
  /** False while a shared board has not arrived yet, so nothing else is shown in its place. */
  ready: boolean
  board: Board; canUndo: boolean; canRedo: boolean; status: Status
}

interface Saved { board: Board; etag: string | null; pending: Action[] }

interface Options {
  initial: Board
  /** Opened from a share link: show an error instead of a sample when the board is not on the server. */
  joining?: boolean
  url: string
  fetch?: typeof fetch
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  key?: string
  delay?: number
}

const HISTORY = 50

/**
 * Holds the board and keeps it in step with the server.
 *
 * Every change is applied locally first and remembered in `pending`. A save sends the version it was
 * based on; if someone else saved in between, the server answers 409 with their board, and the pending
 * actions are replayed on top of it. Two people can move different cards at once and both moves survive.
 */
export class BoardStore {
  private board: Board
  private past: Board[] = []
  private future: Board[] = []
  private pending: Action[] = []
  private etag: string | null = null
  private status: Status = 'saving'
  private listeners = new Set<() => void>()
  private snapshot: Snapshot
  private busy: Promise<void> | null = null
  private timer?: ReturnType<typeof setTimeout>
  /** While true, other people's changes wait. Set during a drag so cards do not jump. */
  paused = false

  constructor(private o: Options) {
    this.board = o.initial
    const saved = this.read()
    if (saved) Object.assign(this, saved)
    this.snapshot = this.take()
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  getSnapshot = () => this.snapshot

  act(action: Action) {
    const next = apply(this.board, action)
    if (next === this.board) return
    this.past = [...this.past, this.board].slice(-HISTORY)
    this.future = []
    this.commit(next, action)
  }
  undo() {
    const board = this.past.pop()
    if (!board) return
    this.future.push(this.board)
    this.commit(board, { type: 'replace', board })
  }
  redo() {
    const board = this.future.pop()
    if (!board) return
    this.past.push(this.board)
    this.commit(board, { type: 'replace', board })
  }

  /** Saves when there is something to save, otherwise looks for other people's changes. */
  sync(): Promise<void> {
    clearTimeout(this.timer)
    this.busy ??= this.run().finally(() => {
      this.busy = null
    })
    return this.busy
  }

  /** Makes sure the board exists on the server before its link is shared. Newer changes can follow later. */
  async publish() {
    if (this.etag) return void this.sync()
    if (!this.pending.length) this.pending.push({ type: 'replace', board: this.board })
    await this.busy
    await this.sync()
    if (!this.etag) throw new Error('not saved')
  }

  private async run() {
    try {
      if (!this.pending.length) await this.pull()
      while (this.pending.length && this.status !== 'missing') await this.push()
      if (this.status !== 'missing') this.setStatus('saved')
    } catch {
      this.setStatus('offline')
    }
  }

  private async pull() {
    const res = await this.request()
    if (!res.ok) throw new Error(String(res.status))
    const { board, etag } = await res.json()
    const remote = parseBoard(board)
    if (!remote) {
      if (this.o.joining && !this.etag) this.setStatus('missing')
      return
    }
    // Something may have changed here while waiting. If so the next push sorts it out.
    if (etag === this.etag || this.pending.length || this.paused) return
    this.adopt(remote, etag)
  }

  private async push() {
    const sent = this.pending.length
    const res = await this.request({
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ board: this.board, etag: this.etag }),
    })
    if (res.status === 409) {
      const { board, etag } = await res.json()
      const remote = parseBoard(board)
      if (!remote) throw new Error('bad board')
      this.adopt(this.pending.reduce(apply, remote), etag)
      return
    }
    if (!res.ok) throw new Error(String(res.status))
    this.etag = (await res.json()).etag
    this.pending = this.pending.slice(sent)
    this.write()
  }

  private request(init?: RequestInit) {
    return (this.o.fetch ?? fetch)(this.o.url, { ...init, signal: AbortSignal.timeout(15_000) })
  }

  /** Takes a board from the server. Old undo steps would erase other people's work, so they go. */
  private adopt(board: Board, etag: string) {
    this.board = board
    this.etag = etag
    this.past = []
    this.future = []
    this.write()
    this.emit()
  }

  private commit(board: Board, action: Action) {
    this.board = board
    this.pending.push(action)
    this.status = 'saving'
    this.write()
    this.emit()
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.sync(), this.o.delay ?? 700)
  }

  private setStatus(status: Status) {
    if (status === this.status) return
    this.status = status
    this.emit()
  }
  private take(): Snapshot {
    return { ready: !this.o.joining || this.etag !== null, board: this.board, canUndo: this.past.length > 0, canRedo: this.future.length > 0, status: this.status }
  }
  private emit() {
    this.snapshot = this.take()
    this.listeners.forEach((fn) => fn())
  }

  private read(): Saved | null {
    if (!this.o.storage || !this.o.key) return null
    try {
      const saved = JSON.parse(this.o.storage.getItem(this.o.key) ?? 'null')
      const board = parseBoard(saved?.board)
      return board && Array.isArray(saved.pending) ? { board, etag: saved.etag ?? null, pending: saved.pending } : null
    } catch {
      return null
    }
  }
  private write() {
    if (!this.o.storage || !this.o.key) return
    try {
      const { board, etag, pending } = this
      this.o.storage.setItem(this.o.key, JSON.stringify({ board, etag, pending } satisfies Saved))
    } catch {
      // Storage is full or blocked. The server copy still works.
    }
  }
}
