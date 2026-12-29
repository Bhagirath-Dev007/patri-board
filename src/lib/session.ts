import { toISO } from './dates.ts'
import { sampleBoard } from './sample.ts'
import { BoardStore } from './store.ts'

const CURRENT = 'patri:board'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

/**
 * Opens the board named in the address (#b=<id>), or the last one used in this browser.
 * Each board is stored under its own key, so opening a shared link never overwrites another board.
 */
function openBoard() {
  const fromLink = new URLSearchParams(location.hash.slice(1)).get('b')
  const known = localStorage.getItem(CURRENT)
  const shared = fromLink && UUID.test(fromLink) ? fromLink : null
  const id = shared ?? known ?? crypto.randomUUID()
  localStorage.setItem(CURRENT, id)
  // Typing another board's link into an open tab only changes the hash.
  addEventListener('hashchange', () => location.reload())
  return new BoardStore({
    initial: sampleBoard(toISO(new Date())),
    joining: shared !== null && shared !== known,
    url: `/api/boards/${id}`,
    storage: localStorage,
    key: `patri:board:${id}`,
  })
}

let store: BoardStore | undefined
export const getStore = () => (store ??= openBoard())

export const shareLink = () => `${location.origin}/board#b=${localStorage.getItem(CURRENT)}`

export function leaveBoard() {
  localStorage.removeItem(CURRENT)
  history.replaceState(null, '', location.pathname)
  location.reload()
}
