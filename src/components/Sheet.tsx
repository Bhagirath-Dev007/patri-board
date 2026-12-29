import { useCallback, useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { gsap, reducedMotion } from '../lib/motion.ts'

interface Props {
  label: string
  onClose: () => void
  /** `close` plays the closing animation first. Use it for buttons inside the sheet. */
  children: (close: (after?: () => void) => void) => ReactNode
}

const phone = () => matchMedia('(width < 40rem)').matches

/** Slides up from the bottom on phones, where a swipe down closes it. A centred window on larger screens. */
export function Sheet({ label, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closing = useRef(false)
  const drag = useRef<{ y: number; time: number } | null>(null)

  useEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    closing.current = false
    const tween = reducedMotion() ? null
      : phone() ? gsap.from(el, { yPercent: 100, duration: 0.42, ease: 'power3.out', clearProps: 'transform' })
      : gsap.from(el, { y: 24, opacity: 0, duration: 0.25, ease: 'power2.out', clearProps: 'all' })
    return () => {
      tween?.revert()
      el.close()
    }
  }, [])

  const close = useCallback((after?: () => void) => {
    if (closing.current) return
    closing.current = true
    const done = () => {
      after?.()
      onClose()
    }
    if (reducedMotion()) return done()
    gsap.to(dialog.current, phone()
      ? { y: dialog.current!.offsetHeight, duration: 0.24, ease: 'power2.in', onComplete: done }
      : { opacity: 0, duration: 0.14, onComplete: done })
  }, [onClose])

  const release = (e: PointerEvent) => {
    const start = drag.current
    drag.current = null
    if (!start) return
    const far = e.clientY - start.y
    const speed = far / Math.max(1, e.timeStamp - start.time)
    if (far > 110 || (far > 30 && speed > 0.5)) close()
    else gsap.to(dialog.current, { y: 0, duration: 0.3, ease: 'back.out(1.6)', clearProps: 'transform' })
  }

  return (
    <dialog ref={dialog} aria-label={label}
      onCancel={(e) => { e.preventDefault(); close() }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}
      className="m-auto max-h-[88dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-[1.75rem] bg-white text-ink backdrop:bg-ink/60 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
        <div aria-hidden="true" className="sticky top-0 z-10 -mx-5 grid h-8 cursor-grab touch-none place-items-center bg-white sm:hidden"
          onPointerDown={(e) => { drag.current = { y: e.clientY, time: e.timeStamp }; e.currentTarget.setPointerCapture(e.pointerId) }}
          onPointerMove={(e) => drag.current && gsap.set(dialog.current, { y: Math.max(0, e.clientY - drag.current.y) })}
          onPointerUp={release} onPointerCancel={release}>
          <span className="h-1.5 w-12 rounded-full bg-stone" />
        </div>
        {children(close)}
      </div>
    </dialog>
  )
}
