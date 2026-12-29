import { addDays } from './dates.ts'
import type { Board, Card, Label } from './types.ts'

const blank = (title: string, isSample: boolean): Board => ({
  title, isSample, cards: {}, nextNo: 1,
  columns: [
    { id: 'todo', title: 'To do', limit: null, cardIds: [] },
    { id: 'doing', title: 'In progress', limit: 3, cardIds: [] },
    { id: 'review', title: 'Review', limit: null, cardIds: [] },
    { id: 'done', title: 'Done', limit: null, cardIds: [] },
  ],
})

export const emptyBoard = () => blank('My board', false)

type Row = [column: number, title: string, label: Label, due: number | null, note?: string, checklist?: string[], ticked?: number]

export function sampleBoard(today: string): Board {
  const board = blank('Chai café opening', true)
  const rows: Row[] = [
    [3, 'Sign the shop rent agreement', 'paperwork', null],
    [3, 'Finalise café name and logo', 'marketing', null],
    [3, 'Apply for FSSAI licence', 'paperwork', null, 'Acknowledgement slip is in the blue file.'],
    [2, 'Menu card design', 'marketing', 1, 'Check Hindi spellings before printing.', ['Prices match the rate list', 'Hindi names checked', 'Veg marks added'], 2],
    [2, 'Quote for gas connection', 'setup', 3],
    [1, 'Buy steel kettles and kulhads', 'purchase', 0, 'Compare rates at two wholesalers.', ['Two 10-litre kettles', '500 kulhads', 'Strainers', 'Serving trays'], 2],
    [1, 'Hire two helpers', 'people', 4, '', ['Post in the local group', 'Trial day', 'Agree on salary'], 1],
    [1, 'Paint and wiring', 'setup', -2, 'Electrician is coming again on Saturday.'],
    [0, 'Put up UPI QR code at the counter', 'money', 5],
    [0, 'Order milk supply on monthly rate', 'purchase', 6],
    [0, 'Open current account', 'money', 8, '', ['PAN card copy', 'Rent agreement', 'Two photos']],
    [0, 'Invite neighbours for opening day', 'marketing', 12],
    [0, 'Get listed on Google Maps', 'marketing', null],
  ]
  for (const [column, title, label, due, note = '', checklist = [], ticked = 0] of rows) {
    const no = board.nextNo++
    const card: Card = {
      id: `sample-${no}`, no, title, label, note,
      due: due === null ? null : addDays(today, due),
      checklist: checklist.map((text, i) => ({ id: `item-${i}`, text, done: i < ticked })),
    }
    board.cards[card.id] = card
    board.columns[column].cardIds.push(card.id)
  }
  return board
}
