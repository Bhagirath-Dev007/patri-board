import { useRef, useState } from 'react'
import { gsap, reducedMotion, useGSAP } from '../lib/motion.ts'

const COLUMNS = [['To do', 'bg-sky'], ['In progress', 'bg-tang'], ['Done', 'bg-lime']] as const
const CARDS: [text: string, column: number, row: number][] = [
  ['Pick a launch date', 0, 0], ['Write the first email', 0, 1], ['Film the demo', 0, 2],
  ['Fix sign-up on phones', 1, 0], ['Choose photos', 1, 1], ['Set the price', 2, 0],
]
const left = (column: number) => `${2.1 + column * 32.8}%`
const top = (row: number) => `${21 + row * 19}%`

const Pointer = ({ name, color }: { name: string; color: string }) => (
  <div data-pointer={name} className="absolute z-20 flex items-start" style={{ left: name === 'Asha' ? '20%' : '58%', top: '88%' }}>
    <svg viewBox="0 0 28 28" className="w-[2.6cqw] min-w-4"><path d="M5 3l17 10-8 2-4 8z" className="fill-ink stroke-white" strokeWidth="2" strokeLinejoin="round" /></svg>
    <span className={`mt-[2cqw] -ml-[0.4cqw] rounded-full px-[1.2cqw] py-[0.35cqw] text-[max(0.65rem,1.5cqw)] font-medium ${color}`}>{name}</span>
  </div>
)

/** A small board that two people work on at the same time, on a loop. */
export function Stage() {
  const root = useRef<HTMLDivElement>(null)
  const timeline = useRef<gsap.core.Timeline>(null)
  const [paused, setPaused] = useState(false)

  useGSAP(() => {
    if (reducedMotion()) return
    const card = (i: number) => `[data-demo="${i}"]`
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8, delay: 1.4, defaults: { ease: 'power2.inOut' } })
    timeline.current = tl
    const carry = (who: string, i: number, column: number, row: number, from: [number, number], at: number) => {
      const p = `[data-pointer="${who}"]`
      const spot = (c: number, r: number) => ({ left: `${2.1 + c * 32.8 + 19}%`, top: `${21 + r * 19 + 9}%` })
      const tilt = column > from[0] ? 5 : -5
      tl.to(p, { ...spot(...from), duration: 0.7 }, at)
        .to(card(i), { rotation: tilt, scale: 1.05, zIndex: 10, duration: 0.2 }, at + 0.7)
        .to(card(i), { left: left(column), top: top(row), duration: 0.95 }, at + 0.85)
        .to(p, { ...spot(column, row), duration: 0.95 }, at + 0.85)
        .to(card(i), { rotation: 0, scale: 1, duration: 0.4, ease: 'back.out(3)' }, at + 1.8)
        .set(card(i), { zIndex: 1 }, at + 2.2)
    }
    const shift = (i: number, row: number, at: number) => tl.to(card(i), { top: top(row), duration: 0.4 }, at)
    carry('Asha', 0, 1, 2, [0, 0], 0)
    shift(1, 0, 1.1); shift(2, 1, 1.15)
    carry('Ravi', 3, 2, 1, [1, 0], 0.5)
    shift(4, 0, 1.6); shift(0, 1, 2.1)
    carry('Asha', 1, 1, 2, [0, 0], 2.9)
    shift(2, 0, 4)
    carry('Ravi', 4, 2, 2, [1, 0], 3.3)
    shift(0, 0, 4.4); shift(1, 1, 4.9)
    // Everything glides back so that the loop has no jump.
    CARDS.forEach(([, c, r], i) => tl.to(card(i), { left: left(c), top: top(r), duration: 0.8 }, 6.8 + i * 0.05))
    tl.to('[data-pointer=Asha]', { left: '20%', top: '88%', duration: 0.8 }, 6.8).to('[data-pointer=Ravi]', { left: '58%', top: '88%', duration: 0.8 }, 6.8)
  }, { scope: root })

  return (
    <div ref={root} className="@container relative">
      <div role="img" aria-label="Demo: two people, Asha and Ravi, move cards across the same board at the same time." className="relative aspect-[4/3] overflow-hidden rounded-[clamp(1.25rem,3cqw,2.5rem)] bg-ink sm:aspect-[16/9]">
        {COLUMNS.map(([name, color], i) => (
          <div key={name} className={`absolute inset-y-[3%] w-[32%] rounded-[clamp(0.9rem,2.200cqw,1.75rem)] p-[2cqw] ${color}`} style={{ left: `${1.2 + i * 32.8}%` }}>
            <span className="font-display text-[max(0.95rem,2.6cqw)] font-semibold tracking-tight">{name}</span>
          </div>
        ))}
        {CARDS.map(([text, c, r], i) => (
          <div key={text} data-demo={i} className="absolute flex h-[17%] w-[30.2%] items-center rounded-[clamp(0.6rem,1.500cqw,1.25rem)] bg-white shadow-[0_3px_14px_rgb(16_24_32/0.16)] px-[1.6cqw] text-[max(0.7rem,1.700cqw)] leading-tight font-medium" style={{ left: left(c), top: top(r) }}>{text}</div>
        ))}
        <Pointer name="Asha" color="bg-pink" />
        <Pointer name="Ravi" color="bg-butter" />
      </div>
      {!reducedMotion() && (
        <button className="btn absolute right-[2.5cqw] bottom-[3cqw] z-30 max-sm:h-9 max-sm:px-3 max-sm:text-sm" onClick={() => { timeline.current?.paused(!paused); setPaused(!paused) }}>{paused ? 'Play demo' : 'Pause demo'}</button>
      )}
    </div>
  )
}
