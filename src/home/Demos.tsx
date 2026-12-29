import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Flip, gsap, reducedMotion, useGSAP } from '../lib/motion.ts'

/** A card on a spring: throw it and it comes back, leaning with the speed of the hand. */
export function TossDemo() {
  const card = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const el = card.current!
    let start: { x: number; y: number } | null = null
    let lastX = 0
    const lean = gsap.quickTo(el, 'rotation', { duration: 0.35, ease: 'power3' })
    const down = (e: PointerEvent) => {
      gsap.killTweensOf(el, 'x,y')
      start = { x: e.clientX - Number(gsap.getProperty(el, 'x')), y: e.clientY - Number(gsap.getProperty(el, 'y')) }
      lastX = e.clientX
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!start) return
      gsap.set(el, { x: e.clientX - start.x, y: e.clientY - start.y })
      lean(gsap.utils.clamp(-18, 18, (e.clientX - lastX) * 1.4))
      lastX = e.clientX
    }
    const up = () => {
      if (!start) return
      start = null
      lean(-4)
      gsap.to(el, { x: 0, y: 0, duration: reducedMotion() ? 0 : 1.1, ease: 'elastic.out(1, 0.45)' })
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  })
  return (
    <div className="grid min-h-56 flex-1 place-items-center">
      <div ref={card} aria-hidden="true" className="w-64 -rotate-4 cursor-grab touch-none rounded-2xl bg-white p-5 text-lg font-medium select-none active:cursor-grabbing">
        Throw me somewhere
        <span className="mt-3 flex items-center gap-1.5 text-sm font-normal"><span className="size-2.5 rounded-full bg-[#d02c7c]" />Go on</span>
      </div>
    </div>
  )
}

const SLOTS = ['To do', 'In progress', 'Done']

export function KeyDemo() {
  const [slot, setSlot] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const before = useRef<Flip.FlipState | null>(null)
  const move = (by: number) => {
    const next = Math.max(0, Math.min(SLOTS.length - 1, slot + by))
    if (next === slot) return
    before.current = Flip.getState(root.current!.querySelector('[data-flip-id]'))
    setSlot(next)
  }
  useLayoutEffect(() => {
    if (before.current && !reducedMotion()) Flip.from(before.current, { targets: root.current!.querySelector('[data-flip-id]'), duration: 0.45, ease: 'back.out(1.6)' })
    before.current = null
  }, [slot])
  const key = 'grid h-14 place-items-center rounded-2xl bg-white px-6 text-xl font-medium shadow-[0_5px_0_var(--color-ink)] active:translate-y-[5px] active:shadow-none'
  return (
    <div ref={root} onKeyDown={(e) => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1) }}>
      <div className="grid grid-cols-3 gap-2">
        {SLOTS.map((name, i) => (
          <div key={name} className="h-28 rounded-2xl bg-white/45 p-2 text-center text-sm">
            {name}
            {i === slot && <div data-flip-id="key-demo" className="mt-2 grid h-14 place-items-center rounded-xl bg-ink text-white">Card</div>}
          </div>
        ))}
      </div>
      <div className="mt-6 flex gap-3">
        <button className={key} aria-label="Move the card left" onClick={() => move(-1)}>←</button>
        <button className={key} aria-label="Move the card right" onClick={() => move(1)}>→</button>
        <span role="status" className="sr-only">Card is in {SLOTS[slot]}</span>
      </div>
    </div>
  )
}

export function OfflineDemo() {
  const [online, setOnline] = useState(false)
  const [waiting, setWaiting] = useState(2)
  const dots = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!online || !waiting) return
    if (reducedMotion()) return setWaiting(0)
    const tween = gsap.to(dots.current!.children, { y: -90, opacity: 0, stagger: 0.09, duration: 0.4, ease: 'power2.in', onComplete: () => setWaiting(0) })
    return () => void tween.revert()
  }, [online, waiting])
  return (
    <div>
      <div ref={dots} aria-hidden="true" className="flex h-16 flex-wrap items-end gap-2">
        {Array.from({ length: waiting }, (_, i) => <span key={i} className="h-10 w-14 rounded-xl bg-white" />)}
      </div>
      <p role="status" className="mt-4 text-lg font-medium">
        {waiting ? `${waiting} ${waiting === 1 ? 'change' : 'changes'} ${online ? 'on the way' : 'waiting on this device'}` : 'Everything is saved'}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="btn bg-white" disabled={waiting >= 8} onClick={() => setWaiting(waiting + 1)}>Make a change</button>
        <button role="switch" aria-checked={online} onClick={() => setOnline(!online)} className="flex h-11 items-center gap-3 rounded-full pr-2">
          <span className={`flex h-8 w-14 rounded-full p-1 transition-colors ${online ? 'bg-go' : 'bg-ink'}`}><span className={`size-6 rounded-full bg-white transition-transform ${online ? 'translate-x-6' : ''}`} /></span>
          Internet
        </button>
      </div>
    </div>
  )
}
