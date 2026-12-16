# Kanban

A small kanban board: drag cards between columns, undo any move, and the board is
still there when you come back. No server, no account, nothing beyond React.

![Board](docs/screenshots/board.png)

## What it does

- Four columns: Backlog, In progress, Review, Done.
- Drag a card between columns, or drop it on another card to put it in that position.
- Arrow buttons on every card move it one column left or right, so the board works
  without a mouse.
- Undo and redo, with `Ctrl+Z` and `Ctrl+Shift+Z`, up to sixty steps.
- Add cards inline in any column, edit a card's title and note, delete it.
- Saved to `localStorage` on every change and loaded once on boot.

## The parts that are actually interesting

**The rules are plain data and pure functions.** `src/lib/board.js` holds the board
as `{ cards, columns, nextId }` and every operation returns a new board:
`addCard`, `updateCard`, `deleteCard`, `moveCard`, `moveBy`. No React in that file,
so the whole rule set is tested directly, and a bad move cannot half-apply.

**Undo is a bounded history of whole boards.** Every change goes through `commit()`,
which pushes the previous board onto a stack of at most sixty and clears the redo
stack. `undo()` and `redo()` just move the pointer. Because each entry is an
immutable board, an undo cannot leave the board inconsistent, which is what happens
when you try to invert operations by hand.

**Moving a card is one operation, not remove-then-insert.** `moveCard()` filters the
card out of every column first, then inserts it at the requested index. That single
pass is what makes a move inside the same column, a move to an empty column, and a
drop past the end all behave.

**Saved data is treated as untrusted.** `localStorage` can hold a stale schema or
something a person edited by hand. `deserialize()` parses, checks the shape, drops
cards with no title, drops ids that point at nothing, rebuilds the column order from
what is actually there, and recovers `nextId` from the highest card id so a new card
cannot collide with an old one. Junk returns `null` and the board falls back to the
sample cards instead of crashing.

**Drag and drop is an addition, not the only way.** The drag handlers sit on the
cards and columns, and every card also has arrow buttons with real labels, so the
board is usable with a keyboard and still works if a drop event never fires.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 33 tests
npm run build    # static build in dist/
```

## Tests

33 tests in two files:

- `board.test.js` (26) - adding, editing, deleting, moving between and inside
  columns, clamped positions, walking the columns and stopping at the edges, counts,
  undo/redo including the cleared redo stack and the sixty-step limit, a serialize
  round trip, and every way `deserialize` can be handed junk.
- `app.test.jsx` (7) - the board renders the sample cards, the arrow button moves a
  card and the column counts follow, undo puts it back, the add form works, delete
  works, the editor renames a card, and the change reaches `localStorage`.

## Limits

- One board, in one browser. No accounts and no sync between devices.
- No card ordering inside a column beyond drag and drop; there are no "move up"
  buttons.
- No labels, assignees, due dates or search.
- Undo covers board changes only, not the editor being open.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React 18 + Vite |
| State | one immutable board plus a bounded history stack |
| Persistence | `localStorage`, validated on read |
| Tests | vitest + Testing Library |
| Styling | one plain CSS file, no framework |

## License

MIT, Mostafa Ahmed.
