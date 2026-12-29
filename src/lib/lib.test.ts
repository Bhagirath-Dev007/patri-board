import { describe, expect, it } from 'vitest'
import { apply, progress } from './board.ts'
import { addDays, dueText } from './dates.ts'
import { emptyBoard, sampleBoard } from './sample.ts'
import { BoardStore } from './store.ts'
import type { Board } from './types.ts'
import { parseBoard } from './validate.ts'

const today = '2026-12-30'
const ids = (b: Board, column: string) => b.columns.find((c) => c.id === column)!.cardIds
const withCards = (...names: string[]) =>
  names.reduce((b, id) => apply(b, { type: 'add', id, columnId: 'todo', title: id }), emptyBoard())

describe('board', () => {
  it('numbers cards in order', () => {
    const b = withCards('a', 'b')
    expect([b.cards.a.no, b.cards.b.no, b.nextNo]).toEqual([1, 2, 3])
  })
  it('moves within and between columns', () => {
    const b = withCards('a', 'b', 'c')
    expect(ids(apply(b, { type: 'move', id: 'c', columnId: 'todo', beforeId: 'a' }), 'todo')).toEqual(['c', 'a', 'b'])
    const moved = apply(b, { type: 'move', id: 'b', columnId: 'done', beforeId: null })
    expect([ids(moved, 'todo'), ids(moved, 'done')]).toEqual([['a', 'c'], ['b']])
  })
  it('returns the same board when nothing changes', () => {
    const b = withCards('a', 'b')
    expect(apply(b, { type: 'move', id: 'a', columnId: 'todo', beforeId: 'b' })).toBe(b)
    expect(apply(b, { type: 'edit', id: 'gone', patch: { title: 'x' } })).toBe(b)
    expect(apply(b, { type: 'removeColumn', id: 'todo' })).toBe(b)
  })
  it('puts new columns before the last one', () => {
    expect(apply(emptyBoard(), { type: 'addColumn', id: 'x', title: 'Testing' }).columns.map((c) => c.id))
      .toEqual(['todo', 'doing', 'review', 'x', 'done'])
  })
  it('measures progress', () => {
    const b = withCards('a', 'b')
    expect(progress(emptyBoard())).toBe(0)
    expect(progress(apply(b, { type: 'move', id: 'a', columnId: 'done', beforeId: null }))).toBe(0.5)
  })
})

describe('validation', () => {
  it('accepts real boards and rejects broken ones', () => {
    const b = sampleBoard(today)
    const copy = () => structuredClone(b) as Board
    expect(parseBoard(copy())).toEqual(b)
    const twice = copy()
    twice.columns[0].cardIds.push(twice.columns[1].cardIds[0])
    const lost = copy()
    lost.columns[0].cardIds.pop()
    const proto = JSON.parse(JSON.stringify(b).replaceAll('sample-1"', '__proto__"'))
    for (const bad of [twice, lost, proto, null, { ...b, columns: [] }]) expect(parseBoard(bad)).toBeNull()
  })
})

describe('dates', () => {
  it('describes due dates', () => {
    expect(addDays(today, 3)).toBe('2027-01-02')
    expect(dueText('2026-12-29', today)).toEqual({ text: '1 day late', tone: 'late' })
    expect(dueText('2026-12-31', today).tone).toBe('soon')
  })
})

/** A server in memory with the same conflict rule as the Node function. */
function fakeServer() {
  let board: unknown = null
  let version = 0
  const server = { down: false, get board() { return board as Board } , fetch: (async (_url: string, init?: RequestInit) => {
    if (server.down) throw new TypeError('offline')
    const etag = version ? `v${version}` : null
    if (init?.method !== 'PUT') return Response.json({ board, etag })
    const body = JSON.parse(init.body as string)
    if (body.etag !== etag) return Response.json({ board, etag }, { status: 409 })
    board = body.board
    return Response.json({ etag: `v${++version}` })
  }) as unknown as typeof fetch }
  return server
}
const client = (server: ReturnType<typeof fakeServer>, more = {}) =>
  new BoardStore({ initial: withCards('a', 'b', 'c'), url: '/', fetch: server.fetch, delay: 1e6, ...more })

describe('sync', () => {
  it('keeps both changes when two people edit at once', async () => {
    const server = fakeServer()
    const asha = client(server)
    await asha.publish()
    const ravi = client(server)
    await ravi.sync()
    asha.act({ type: 'move', id: 'a', columnId: 'done', beforeId: null })
    ravi.act({ type: 'move', id: 'b', columnId: 'doing', beforeId: null })
    ravi.act({ type: 'add', id: 'd', columnId: 'todo', title: 'New' })
    await asha.sync()
    await ravi.sync()
    await asha.sync()
    for (const b of [server.board, asha.getSnapshot().board, ravi.getSnapshot().board])
      expect([ids(b, 'todo'), ids(b, 'doing'), ids(b, 'done')]).toEqual([['c', 'd'], ['b'], ['a']])
  })
  it('ignores a change to a card someone else deleted', async () => {
    const server = fakeServer()
    const asha = client(server)
    await asha.publish()
    const ravi = client(server)
    await ravi.sync()
    asha.act({ type: 'remove', id: 'a' })
    await asha.sync()
    ravi.act({ type: 'edit', id: 'a', patch: { title: 'late edit' } })
    await ravi.sync()
    expect(ravi.getSnapshot().board.cards.a).toBeUndefined()
    expect(ravi.getSnapshot().status).toBe('saved')
  })
  it('keeps offline changes across a reload and saves them later', async () => {
    const server = fakeServer()
    const kept = new Map<string, string>()
    const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }
    const before = client(server, { storage, key: 'k' })
    server.down = true
    before.act({ type: 'remove', id: 'a' })
    await before.sync()
    expect(before.getSnapshot().status).toBe('offline')
    server.down = false
    const after = client(server, { storage, key: 'k' })
    await after.sync()
    expect(Object.keys(server.board.cards)).toEqual(['b', 'c'])
  })
  it('undoes and redoes', () => {
    const s = client(fakeServer())
    s.act({ type: 'remove', id: 'a' })
    s.undo()
    expect(s.getSnapshot()).toMatchObject({ canUndo: false, canRedo: true })
    expect(s.getSnapshot().board.cards.a).toBeDefined()
    s.redo()
    expect(s.getSnapshot().board.cards.a).toBeUndefined()
  })
  it('reports a share link that leads nowhere', async () => {
    const s = client(fakeServer(), { joining: true })
    await s.sync()
    expect(s.getSnapshot().status).toBe('missing')
  })
})
