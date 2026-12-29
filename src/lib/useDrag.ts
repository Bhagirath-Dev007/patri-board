import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Flip, gsap, reducedMotion } from './motion.ts'

export interface Target { id: string; columnId: string; beforeId: string | null }

interface Options {
  /** Card ids on screen, per column, after search and filters. */
  visible: { columnId: string; title: string; ids: string[] }[]
  onDrop: (target: Target) => void
  onActive: (active: boolean) => void
  announce: (message: string) => void
}

const card = (id: string) => document.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(id)}"]`)

/** Finds the column under the pointer and the card the dragged one would sit in front of. */
function targetAt(x: number, y: number, id: string): Target | null {
  let best: { el: HTMLElement; gap: number } | null = null
  for (const el of document.querySelectorAll<HTMLElement>('[data-column]')) {
    const r = el.getBoundingClientRect()
    const gap = x < r.left ? r.left - x : x > r.right ? x - r.right : 0
    if (!best || gap < best.gap) best = { el, gap }
  }
  const list = best?.el.querySelector<HTMLElement>('[data-list]')
  if (!best || !list) return null
  const top = list.getBoundingClientRect().top
  const next = [...list.querySelectorAll<HTMLElement>('[data-flip-id]')].find(
    // offsetTop ignores transforms, so cards that are mid-animation do not confuse the maths.
    (el) => el.dataset.flipId !== id && top + el.offsetTop + el.offsetHeight / 2 > y)
  return { id, columnId: best.el.dataset.column!, beforeId: next?.dataset.flipId ?? null }
}

const same = (a: Target | null, b: Target | null) => a?.columnId === b?.columnId && a?.beforeId === b?.beforeId

/** Drag and drop for mouse, touch (press and hold) and keyboard (Space, arrows, Space). */
export function useDrag(options: Options) {
  const [target, setTargetState] = useState<Target | null>(null)
  const [hiddenId, setHiddenId] = useState<string | null>(null)
  const [keyboard, setKeyboard] = useState(false)
  const live = useRef(options)
  live.current = options
  const now = useRef<Target | null>(null)
  const before = useRef<Flip.FlipState | null>(null)
  const cleanup = useRef<(() => void) | null>(null)
  const suppressClick = useRef(false)

  /** Remember where the cards are, so the next render can glide them to their new places. */
  const snap = useCallback(() => {
    if (!reducedMotion()) before.current = Flip.getState('[data-flip-id]')
  }, [])

  const setTarget = useCallback((next: Target | null) => {
    snap()
    now.current = next
    setTargetState(next)
  }, [snap])

  useLayoutEffect(() => {
    const state = before.current
    before.current = null
    if (state) Flip.from(state, { targets: '[data-flip-id]', duration: 0.22, ease: 'power2.out', scale: false })
  })

  const finish = useCallback((commit: boolean) => {
    const t = now.current
    if (commit && t) live.current.onDrop(t)
    setTarget(null)
    setKeyboard(false)
    live.current.onActive(false)
  }, [setTarget])

  useEffect(() => () => cleanup.current?.(), [])

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0 || !e.isPrimary || cleanup.current) return
    if (now.current) finish(false)
    suppressClick.current = false
    const el = e.currentTarget
    const touch = e.pointerType !== 'mouse'
    const start = { x: e.clientX, y: e.clientY }
    let point = start
    let lastX = start.x
    let lean: ((angle: number) => void) | undefined
    let ghost: HTMLElement | null = null
    let hold: ReturnType<typeof setTimeout> | undefined

    const place = () => {
      gsap.set(ghost, { x: point.x - start.x, y: point.y - start.y })
      const next = targetAt(point.x, point.y, id)
      if (next && !same(next, now.current)) setTarget(next)
    }
    // Runs every frame: the card leans with the speed of the hand and swings back when it stops.
    const sway = () => {
      lean?.(gsap.utils.clamp(-14, 14, (point.x - lastX) * 0.9))
      lastX = point.x
    }
    const scroll = () => {
      const edge = 56
      const board = document.querySelector<HTMLElement>('[data-board]')!
      const speed = (near: number) => Math.ceil((1 - Math.max(near, 0) / edge) * 14)
      const dx = point.x < edge ? -speed(point.x) : innerWidth - point.x < edge ? speed(innerWidth - point.x) : 0
      const dy = point.y < edge ? -speed(point.y) : innerHeight - point.y < edge ? speed(innerHeight - point.y) : 0
      if (dx) board.scrollLeft += dx
      if (dy) scrollBy(0, dy)
      if (dx || dy) place()
    }
    const lift = () => {
      const r = el.getBoundingClientRect()
      ghost = el.cloneNode(true) as HTMLElement
      ghost.removeAttribute('data-flip-id')
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, {
        position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
        zIndex: '50', pointerEvents: 'none', margin: '0', opacity: '1',
      })
      document.body.append(ghost)
      document.body.style.cursor = 'grabbing'
      ghost.style.boxShadow = '0 18px 40px rgb(16 24 32 / 0.28)'
      if (!reducedMotion()) {
        gsap.to(ghost, { scale: 1.04, duration: 0.15 })
        lean = gsap.quickTo(ghost, 'rotation', { duration: 0.4, ease: 'power3' })
        gsap.ticker.add(sway)
      }
      suppressClick.current = true
      setHiddenId(id)
      live.current.onActive(true)
      gsap.ticker.add(scroll)
      place()
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      point = { x: ev.clientX, y: ev.clientY }
      if (ghost) return place()
      const far = Math.hypot(point.x - start.x, point.y - start.y) > 6
      if (far && touch) stop()
      else if (far) lift()
    }
    const stop = () => {
      clearTimeout(hold)
      gsap.ticker.remove(scroll)
      gsap.ticker.remove(sway)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
      removeEventListener('keydown', escape, true)
      el.removeEventListener('touchmove', holdScroll)
      document.body.style.cursor = ''
      cleanup.current = null
    }
    const settle = (commit: boolean) => {
      const flying = ghost
      stop()
      if (!flying) return
      finish(commit)
      // The click, if the browser fires one, comes right after this event.
      setTimeout(() => { suppressClick.current = false }, 50)
      const land = () => {
        flying.remove()
        setHiddenId(null)
      }
      // Wait for React to put the card in its final place, then fly the ghost to it.
      requestAnimationFrame(() => {
        const home = card(id)
        if (!home || reducedMotion()) return land()
        const list = home.offsetParent!.getBoundingClientRect()
        gsap.to(flying, {
          x: list.left + home.offsetLeft - parseFloat(flying.style.left),
          y: list.top + home.offsetTop - parseFloat(flying.style.top),
          rotation: 0, scale: 1, duration: 0.22, ease: 'power2.out', overwrite: true, onComplete: land,
        })
      })
    }
    const up = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) settle(true) }
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) settle(false) }
    const escape = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || !ghost) return
      ev.stopPropagation()
      settle(false)
    }
    const holdScroll = (ev: TouchEvent) => { if (ghost) ev.preventDefault() }

    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
    addEventListener('keydown', escape, true)
    // On the element itself: touch events keep going to it even after React moves the card elsewhere.
    el.addEventListener('touchmove', holdScroll, { passive: false })
    if (touch) hold = setTimeout(lift, 220)
    cleanup.current = () => {
      stop()
      ghost?.remove()
    }
  }, [finish, setTarget])

  const liftWithKeyboard = useCallback((id: string) => {
    const { visible, announce, onActive } = live.current
    const column = visible.find((c) => c.ids.includes(id))
    if (!column) return
    const i = column.ids.indexOf(id)
    setTarget({ id, columnId: column.columnId, beforeId: column.ids[i + 1] ?? null })
    setKeyboard(true)
    onActive(true)
    announce(`Picked up. Position ${i + 1} of ${column.ids.length} in ${column.title}. Use the arrow keys to move, Space to drop, Escape to cancel.`)
  }, [setTarget])

  const carriedId = keyboard ? target?.id : undefined
  useEffect(() => {
    if (!carriedId) return
    const onKey = (e: KeyboardEvent) => {
      const t = now.current
      if (!t) return
      const { visible, announce } = live.current
      if (e.key === ' ' || e.key === 'Enter') {
        finish(true)
        announce('Dropped.')
      } else if (e.key === 'Escape') {
        finish(false)
        announce('Move cancelled.')
      } else if (e.key.startsWith('Arrow')) {
        const col = visible.findIndex((c) => c.columnId === t.columnId)
        const rest = (i: number) => visible[i].ids.filter((id) => id !== t.id)
        const at = t.beforeId ? rest(col).indexOf(t.beforeId) : rest(col).length
        const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
        const nextCol = Math.max(0, Math.min(visible.length - 1, col + step))
        const ids = rest(nextCol)
        const nextAt = Math.max(0, Math.min(ids.length, at + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0)))
        setTarget({ id: t.id, columnId: visible[nextCol].columnId, beforeId: ids[nextAt] ?? null })
        announce(`Position ${nextAt + 1} of ${ids.length + 1} in ${visible[nextCol].title}.`)
      } else if (e.key === 'Tab') {
        finish(false)
        announce('Move cancelled.')
        return
      } else return
      e.preventDefault()
      e.stopPropagation()
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [carriedId, finish, setTarget])

  // Moving to another column recreates the card, which drops keyboard focus. Give it back.
  const focusId = useRef<string>(undefined)
  useLayoutEffect(() => {
    if (carriedId) focusId.current = carriedId
    const id = focusId.current
    if (!id) return
    const el = card(id)
    if (el !== document.activeElement) el?.focus()
    if (carriedId) el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    else focusId.current = undefined
  }, [target, carriedId])

  return {
    target, snap, onPointerDown, liftWithKeyboard,
    hiddenId, carriedId,
    /** True once, for the click the browser fires at the end of a drag. */
    wasDrag: () => suppressClick.current,
  }
}
