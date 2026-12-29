# Patri

A shared Kanban board that keeps up with you. Drag a card, send the link, and work on the same board at the same time.

**Live demo: https://patri-board.netlify.app**

## Features

- A guided tour on the first visit, which can be skipped and replayed
- Drag cards with a mouse, by touch (press and hold) or by keyboard (Space, arrow keys, Space)
- Share a board by link; two people can change it at once without losing either change
- Works offline and saves when the connection returns
- Due dates, labels, checklists, notes, search and label filter
- Card limit per column, with a warning when there are too many
- Built for phones too: a bottom menu, column tabs, and sheets that close with a swipe
- Undo and redo, also with Ctrl+Z and Ctrl+Y

## Stack

React 19, TypeScript, Tailwind CSS 4, GSAP (Flip, SplitText, ScrollTrigger), Vite, Vitest. The Node API is a Netlify Function that stores boards in Netlify Blobs. Drag and drop is written from scratch, without a library.

## Run it

```bash
npm install
npm run dev     # app, Node function and storage at http://localhost:5173
npm test
npm run build
```

## How it works

| Path | What it does |
| --- | --- |
| `src/lib/board.ts` | Every change to a board, as pure functions |
| `src/lib/store.ts` | Undo history, offline storage and sync |
| `src/lib/useDrag.ts` | Drag and drop for mouse, touch and keyboard |
| `src/components/Tour.tsx` | The first-visit tour |
| `src/home` | Landing page with live demos |
| `netlify/functions/boards.ts` | `GET` and `PUT /api/boards/:id` |

**Two people editing at once.** Each save says which version it was based on (its ETag). If someone else saved first, the server answers `409 Conflict` with their board. The browser then replays its own unsaved changes on top of that board and saves again, so moves to different cards both survive.

**Smooth drags.** The board is drawn as it would look after the drop, and GSAP Flip glides each card from its old place to its new one.

## Known limits

- There are no accounts. The board id is random and works like a private link: anyone who has it can see and change the board.
- Other people's changes appear when the browser next checks, which takes up to about ten seconds.
- If two people edit the same card, the later save wins for the fields it changed. Undoing right after someone else's change can also undo theirs.
