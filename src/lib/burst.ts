import { gsap, reducedMotion } from './motion.ts'

const COLORS = ['#8fd0ff', '#ffb070', '#ffa9d8', '#101820', '#cbbfff']

/** A small pop from behind a card that has just been finished. */
export function burst(el: HTMLElement) {
  if (reducedMotion()) return
  const r = el.getBoundingClientRect()
  for (let i = 0; i < 22; i++) {
    const dot = document.createElement('span')
    const size = gsap.utils.random(7, 15)
    Object.assign(dot.style, {
      position: 'fixed', left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, zIndex: '40', pointerEvents: 'none',
      width: `${size}px`, height: `${i % 3 ? size : size * 2.2}px`, borderRadius: '99px', background: COLORS[i % COLORS.length],
    })
    document.body.append(dot)
    const angle = (i / 22) * Math.PI * 2
    const reach = gsap.utils.random(0.7, 1.15)
    gsap.timeline({ onComplete: () => dot.remove() })
      .to(dot, { x: Math.cos(angle) * r.width * 0.72 * reach, y: Math.sin(angle) * 110 * reach, rotation: gsap.utils.random(-200, 200), duration: 0.55, ease: 'power3.out' })
      .to(dot, { y: '+=50', scale: 0, duration: 0.45, ease: 'power2.in' })
  }
}
