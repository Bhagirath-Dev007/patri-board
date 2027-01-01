import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, reducedMotion } from '../lib/motion.ts'

interface Step { target?: string; title: string; text: string; drag?: boolean }

const STEPS: Step[] = [
  { title: 'Welcome to Patri', text: 'Here is a quick look at where everything is. It takes about half a minute, and you can skip it at any point.' },
  { target: '[data-flip-id]', drag: true, title: 'Drag a card to move it', text: 'Pull it to another column with a mouse. On a phone, press and hold first. With a keyboard, press Space and use the arrow keys.' },
  { target: '[data-tour=add]', title: 'Add a card', text: 'Type what needs doing and press Enter. Click any card later to add a due date, a label, notes or a checklist.' },
  { target: '[data-tour=column]', title: 'Edit a column', text: 'Rename it here, or set how many cards it should hold at once. Patri warns you when there are too many.' },
  { target: '[data-tour=find]', title: 'Find a card', text: 'Search by word, or show only one label.' },
  { target: '[data-tour=undo]', title: 'Changed your mind?', text: 'Undo any change here. With a keyboard, press Ctrl+Z, or Ctrl+Y to redo.' },
  { target: '[data-tour=share]', title: 'Work on it together', text: 'Send this link to someone and you can both change the board at once. Anyone who has the link can edit.' },
]
const GAP = 14

/** Phones and larger screens keep some controls in different places. Point at the one on screen. */
const find = ({ target }: Step) =>
  target ? [...document.querySelectorAll<HTMLElement>(target)].find((el) => el.getClientRects().length > 0) : undefined

export function Tour({ onClose }: { onClose: () => void }) {
  const [at, setAt] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const hole = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const demo = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const step = STEPS[at]
  const last = at === STEPS.length - 1

  // Open before placing the card: a closed dialog has no size to measure.
  useLayoutEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])

  const place = useCallback((animate: boolean) => {
    const target = find(step)
    const box = card.current!
    const duration = animate && !reducedMotion() ? 0.45 : 0
    const to = { duration, ease: 'power3.out', overwrite: true }
    const { offsetWidth: w, offsetHeight: h } = box
    if (!target) {
      gsap.to(hole.current, { ...to, left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 })
      gsap.to(box, { ...to, left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 })
      return
    }
    target.scrollIntoView({ block: 'center', inline: 'center' })
    const r = target.getBoundingClientRect()
    gsap.to(hole.current, { ...to, left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12 })
    const below = r.bottom + GAP + h < innerHeight
    const top = below ? r.bottom + GAP : r.top - GAP - h
    gsap.to(box, {
      ...to,
      left: Math.max(12, Math.min(innerWidth - w - 12, r.left)),
      top: Math.max(12, Math.min(innerHeight - h - 12, top)),
    })
  }, [step])

  useLayoutEffect(() => {
    place(true)
    heading.current?.focus()
    const again = () => place(false)
    addEventListener('resize', again)
    return () => removeEventListener('resize', again)
  }, [place])

  // Show the drag rather than only describing it: a copy of the card travels to the next column.
  useEffect(() => {
    const stage = demo.current!
    const target = step.drag && find(step)
    if (!target || reducedMotion()) return
    const r = target.getBoundingClientRect()
    const copy = target.cloneNode(true) as HTMLElement
    copy.removeAttribute('data-flip-id')
    copy.removeAttribute('tabindex')
    Object.assign(copy.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
    stage.prepend(copy)
    const pointer = stage.querySelector('svg')
    const start = { left: r.left + r.width * 0.6, top: r.top + r.height * 0.6 }
    gsap.set(pointer, { ...start, x: 0, y: 0 })
    const x = Math.min(r.width + 28, Math.max(90, innerWidth - r.left - r.width * 0.6 - 40))
    const tl = gsap.timeline({ repeat: 2, repeatDelay: 0.4, delay: 0.5, onComplete: () => void gsap.to(stage, { autoAlpha: 0, duration: 0.2 }) })
      .set(stage, { autoAlpha: 1 })
      .to(copy, { rotation: 5, scale: 1.03, duration: 0.2 })
      .to([copy, pointer], { x, duration: 0.9, ease: 'power2.inOut' })
      .to(copy, { rotation: 0, scale: 1, duration: 0.25, ease: 'back.out(3)' })
      .to(stage, { autoAlpha: 0, duration: 0.25, delay: 0.35 })
    return () => {
      tl.kill()
      copy.remove()
      gsap.set(stage, { autoAlpha: 0 })
    }
  }, [step])

  return (
    <dialog ref={dialog} aria-labelledby="tour-title" aria-describedby="tour-text"
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' && !last) setAt(at + 1)
        if (e.key === 'ArrowLeft' && at) setAt(at - 1)
      }}>
      <div ref={hole} aria-hidden="true" className="absolute rounded-3xl shadow-[0_0_0_200vmax_rgb(16_24_32/0.66)]" />
      <div ref={demo} aria-hidden="true" className="pointer-events-none invisible absolute inset-0">
        <svg width="28" height="28" viewBox="0 0 28 28" className="absolute"><path d="M5 3l17 10-8 2-4 8z" className="fill-ink stroke-white" strokeWidth="2" strokeLinejoin="round" /></svg>
      </div>
      <div ref={card} className="absolute w-[min(23rem,calc(100vw-1.5rem))] rounded-3xl bg-white p-6 text-ink">
        <h2 ref={heading} id="tour-title" tabIndex={-1} className="text-2xl leading-tight font-semibold tracking-tight outline-none">{step.title}</h2>
        <p id="tour-text" className="mt-2 leading-relaxed text-dim">{step.text}</p>
        <div className="mt-5 flex items-center gap-1.5" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => <span key={s.title} className={`h-1.5 rounded-full transition-all ${i === at ? 'w-6 bg-ink' : 'w-1.5 bg-stone'}`} />)}
        </div>
        <div className="mt-5 flex items-center gap-2">
          {!last && <button className="-ml-3 h-11 rounded-full px-3 text-dim underline-offset-4 hover:text-ink hover:underline" onClick={onClose}>Skip tour</button>}
          <span className="flex-1" />
          {at > 0 && <button className="btn" onClick={() => setAt(at - 1)}>Back</button>}
          <button className="btn-main" onClick={() => (last ? onClose() : setAt(at + 1))}>{last ? 'Start using Patri' : at ? 'Next' : 'Show me'}</button>
        </div>
      </div>
    </dialog>
  )
}
