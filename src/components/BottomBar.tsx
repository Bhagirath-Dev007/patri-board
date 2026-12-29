import type { ReactNode } from 'react'

const PATHS = {
  find: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.500 4.500" /></>,
  undo: <path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 010 11h-3" />,
  add: <path d="M12 5v14M5 12h14" />,
  share: <path d="M12 15V4M7.500 8L12 3.500 16.500 8M5 13v5.500A1.500 1.500 0 006.500 20h11a1.500 1.500 0 001.500-1.500V13" />,
  more: <path d="M5 8h14M5 16h14" />,
  play: <path d="M8 5l11 7-11 7z" />,
  spark: <path d="M12 4v16M4 12h16M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  up: <path d="M12 20V5M6 11l6-6 6 6" />,
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
)

export function BarItem({ icon, label, badge, ...rest }: { icon: IconName; label: string; badge?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className="relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs text-white transition-transform active:scale-90 disabled:opacity-40">
      <Icon name={icon} />{label}
      {badge && <span className="absolute top-1.5 left-1/2 ml-2.5 size-2.5 rounded-full bg-lime"><span className="sr-only"> (on)</span></span>}
    </button>
  )
}

/** The thumb-reach menu on phones. Slides away while `hidden`, for instance during a drag. */
export function BottomBar({ label, hidden = false, children }: { label: string; hidden?: boolean; children: ReactNode }) {
  return (
    <nav aria-label={label} className={`fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-1 rounded-[1.75rem] bg-ink p-1.5 shadow-[0_12px_32px_rgb(16_24_32/0.3)] transition-transform duration-300 sm:hidden ${hidden ? 'translate-y-[150%]' : ''}`}>
      {children}
    </nav>
  )
}
