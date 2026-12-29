import type { PointerEvent } from 'react'
import { LABEL_COLOR } from '../lib/colors.ts'
import { dueText } from '../lib/dates.ts'
import { LABEL_NAME, type Card } from '../lib/types.ts'

const TONE = { late: 'font-semibold text-stop', soon: 'font-semibold text-caution', later: 'text-dim' }

interface Props {
  card: Card
  today: string
  finished: boolean
  hidden: boolean
  carried: boolean
  onOpen: () => void
  onLift: () => void
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
}

export function CardView({ card, today, finished, hidden, carried, onOpen, onLift, onPointerDown }: Props) {
  const due = card.due && !finished ? dueText(card.due, today) : null
  const total = card.checklist.length
  const ticked = card.checklist.filter((i) => i.done).length
  return (
    <div role="button" tabIndex={0} data-flip-id={card.id} aria-describedby="card-help"
      className={`card ${hidden ? 'opacity-35' : ''} ${carried ? 'outline-4 -outline-offset-4 outline-ink' : ''}`}
      onPointerDown={onPointerDown} onClick={onOpen} onContextMenu={(e) => hidden && e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); onOpen() }
        if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); onLift() }
      }}>
      <p data-title className="text-[1.0625rem] leading-snug font-medium wrap-anywhere">{card.title}</p>
      {(card.label || due) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {card.label && <span className="flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${LABEL_COLOR[card.label]}`} />{LABEL_NAME[card.label]}</span>}
          {due && <span className={TONE[due.tone]}>{due.text}</span>}
        </div>
      )}
      {total > 0 && (
        <div className="mt-3 flex items-center gap-3 text-sm text-dim">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist"><span className="block h-full rounded-full bg-ink" style={{ width: `${(ticked / total) * 100}%` }} /></span>
          {ticked}/{total}<span className="sr-only"> checked</span>
        </div>
      )}
    </div>
  )
}
