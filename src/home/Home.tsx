import { useRef } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { BarItem, BottomBar } from '../components/BottomBar.tsx'
import { Logo } from '../components/Logo.tsx'
import { gsap, reducedMotion, useGSAP } from '../lib/motion.ts'
import { KeyDemo, OfflineDemo, TossDemo } from './Demos.tsx'
import { Stage } from './Stage.tsx'

gsap.registerPlugin(ScrollTrigger, SplitText)

const jump = (id?: string) => {
  const behavior = reducedMotion() ? 'instant' : 'smooth'
  if (id) document.getElementById(id)?.scrollIntoView({ behavior })
  else scrollTo({ top: 0, behavior })
}

export default function Home({ onOpen }: { onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (reducedMotion()) return
    SplitText.create('[data-headline]', {
      type: 'words,chars', mask: 'words', autoSplit: true,
      onSplit: (s) => gsap.from(s.chars, { yPercent: 110, rotation: 8, duration: 0.9, stagger: 0.022, ease: 'power4.out', onComplete: () => s.revert() }),
    })
    gsap.from('[data-after]', { opacity: 0, y: 24, duration: 0.7, delay: 0.55, stagger: 0.1, ease: 'power2.out' })
    // The board lies back at first and stands up as you scroll to it.
    gsap.fromTo('[data-stage]', { rotationX: 24, scale: 0.93, transformPerspective: 1400, transformOrigin: 'center top' },
      { rotationX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-stage]', start: 'top 85%', end: 'top 20%', scrub: 0.4 } })
  }, { scope: root })

  const panel = 'flex flex-col justify-between gap-10 rounded-[2rem] p-7 sm:p-10'
  const title = 'text-3xl leading-[1.05] font-semibold tracking-tight sm:text-4xl'
  return (
    <div ref={root} className="overflow-x-clip">
      <header className="mx-auto flex max-w-[100rem] items-center justify-between px-5 py-5 sm:px-10">
        <Logo />
        <button className="btn max-sm:hidden" onClick={onOpen}>Open the board</button>
      </header>

      <main className="mx-auto max-w-[100rem] px-5 sm:px-10">
        <h1 data-headline className="pt-[6vh] text-[18vw] leading-[0.86] sm:text-[min(11.4vw,11.8rem)] sm:whitespace-nowrap font-bold tracking-[-0.045em]">Get work moving.</h1>
        <div className="mt-8 flex flex-col gap-6 sm:mt-12 sm:flex-row sm:items-end sm:justify-between">
          <p data-after className="max-w-md text-xl leading-snug text-pretty sm:text-2xl">Patri is a shared board for everything you need to get done. Open it, drag a card, send the link.</p>
          <div data-after className="shrink-0">
            <button className="btn-main h-16 px-9 text-xl" onClick={onOpen}>Try it now</button>
            <p className="mt-3 text-dim">Free, with no sign-up</p>
          </div>
        </div>

        <div data-stage id="demo" className="mt-14 scroll-mt-6 sm:mt-20"><Stage /></div>

        <h2 id="try" className="mt-28 scroll-mt-6 max-w-4xl text-[clamp(2.4rem,6vw,5.500rem)] leading-[0.95] font-semibold tracking-[-0.035em] sm:mt-40">Try the good parts right here.</h2>
        <div className="mt-10 grid gap-4 sm:mt-14 lg:grid-cols-12">
          <section className={`bg-pink lg:col-span-7 ${panel}`}>
            <div><h3 className={title}>Cards with some weight to them</h3><p className="mt-3 max-w-md text-lg">They lean when you move fast and settle when you let go.</p></div>
            <TossDemo />
          </section>
          <section className={`bg-sky lg:col-span-5 ${panel}`}>
            <div><h3 className={title}>No mouse needed</h3><p className="mt-3 max-w-md text-lg">Every card can be moved from the keyboard, and screen readers hear where it went.</p></div>
            <KeyDemo />
          </section>
          <section className={`bg-butter lg:col-span-5 ${panel}`}>
            <div><h3 className={title}>Lost signal? Carry on.</h3><p className="mt-3 max-w-md text-lg">Changes wait on your device and save when the internet is back. Switch it on to see.</p></div>
            <OfflineDemo />
          </section>
          <section className={`bg-ink text-white lg:col-span-7 ${panel}`}>
            <h3 className="text-[clamp(2.4rem,5vw,4.500rem)] leading-[0.95] font-semibold tracking-[-0.035em]">Two people, one board, nothing overwritten.</h3>
            <p className="max-w-lg text-lg text-white/85">When you both save at once, Patri takes the newest board and puts your changes on top. Move different cards and both moves stay.</p>
          </section>
        </div>

        <section className="my-4 rounded-[2rem] bg-lime px-7 py-16 sm:px-10 sm:py-28">
          <h2 className="text-[clamp(3rem,10vw,10rem)] leading-[0.88] font-bold tracking-[-0.045em]">Your board is ready.</h2>
          <button className="btn-main mt-10 h-16 px-9 text-xl" onClick={onOpen}>Open the board</button>
        </section>
      </main>
      <footer className="mx-auto max-w-[100rem] px-5 pt-4 pb-10 text-dim max-sm:pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-10">Built by Bhagirath Halder with React, Node and GSAP.</footer>

      <BottomBar label="Page menu">
        <BarItem icon="up" label="Top" onClick={() => jump()} />
        <BarItem icon="play" label="Demo" onClick={() => jump('demo')} />
        <BarItem icon="spark" label="Try it" onClick={() => jump('try')} />
        <button className="h-14 shrink-0 rounded-3xl bg-lime px-5 font-medium text-ink transition-transform active:scale-95" onClick={onOpen}>Open board</button>
      </BottomBar>
    </div>
  )
}
