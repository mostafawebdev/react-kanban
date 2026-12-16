import { describe, expect, it } from 'vitest'
import {
  COLUMNS,
  addCard,
  columnOf,
  commit,
  counts,
  createHistory,
  deleteCard,
  deserialize,
  emptyBoard,
  moveBy,
  moveCard,
  redo,
  sampleBoard,
  serialize,
  undo,
  updateCard,
} from '../lib/board.js'

function seeded() {
  let board = emptyBoard()
  board = addCard(board, { title: 'One', column: 'backlog' })
  board = addCard(board, { title: 'Two', column: 'backlog' })
  board = addCard(board, { title: 'Three', column: 'doing', notes: '  spaced  ' })
  return board
}

describe('addCard', () => {
  it('adds a card to the end of a column', () => {
    const board = seeded()

    expect(board.columns.backlog).toEqual(['card-1', 'card-2'])
    expect(board.cards['card-1'].title).toBe('One')
    expect(board.cards['card-3'].notes).toBe('spaced')
  })

  it('refuses an empty title', () => {
    const board = seeded()

    expect(addCard(board, { title: '   ' })).toBe(board)
  })

  it('refuses an unknown column', () => {
    const board = seeded()

    expect(addCard(board, { title: 'Nope', column: 'archive' })).toBe(board)
  })
})

describe('updateCard', () => {
  it('changes the title and notes', () => {
    const board = updateCard(seeded(), 'card-1', { title: ' One edited ', notes: 'note' })

    expect(board.cards['card-1'].title).toBe('One edited')
    expect(board.cards['card-1'].notes).toBe('note')
  })

  it('refuses a blank title', () => {
    const board = seeded()

    expect(updateCard(board, 'card-1', { title: '  ' })).toBe(board)
  })

  it('ignores an unknown card', () => {
    const board = seeded()

    expect(updateCard(board, 'card-99', { title: 'x' })).toBe(board)
  })
})

describe('deleteCard', () => {
  it('removes the card from its column', () => {
    const board = deleteCard(seeded(), 'card-1')

    expect(board.cards['card-1']).toBeUndefined()
    expect(board.columns.backlog).toEqual(['card-2'])
  })

  it('ignores an unknown card', () => {
    const board = seeded()

    expect(deleteCard(board, 'card-99')).toBe(board)
  })
})

describe('moveCard', () => {
  it('moves between columns at the end', () => {
    const board = moveCard(seeded(), 'card-1', 'review')

    expect(board.columns.backlog).toEqual(['card-2'])
    expect(board.columns.review).toEqual(['card-1'])
    expect(columnOf(board, 'card-1')).toBe('review')
  })

  it('moves to a position inside a column', () => {
    let board = seeded()
    board = addCard(board, { title: 'Four', column: 'doing' })
    board = moveCard(board, 'card-4', 'doing', 0)

    expect(board.columns.doing).toEqual(['card-4', 'card-3'])
  })

  it('reorders inside the same column', () => {
    const board = moveCard(seeded(), 'card-2', 'backlog', 0)

    expect(board.columns.backlog).toEqual(['card-2', 'card-1'])
  })

  it('clamps a position past the end', () => {
    const board = moveCard(seeded(), 'card-1', 'review', 99)

    expect(board.columns.review).toEqual(['card-1'])
  })

  it('ignores an unknown card or column', () => {
    const board = seeded()

    expect(moveCard(board, 'card-99', 'review')).toBe(board)
    expect(moveCard(board, 'card-1', 'archive')).toBe(board)
  })
})

describe('moveBy', () => {
  it('moves one column left or right', () => {
    let board = moveBy(seeded(), 'card-1', 1)
    expect(columnOf(board, 'card-1')).toBe('doing')

    board = moveBy(board, 'card-1', -1)
    expect(columnOf(board, 'card-1')).toBe('backlog')
  })

  it('walks the columns and stays put past either edge', () => {
    const board = seeded()

    // card-1 is in backlog, card-3 is in doing
    expect(columnOf(moveBy(board, 'card-1', -1), 'card-1')).toBe('backlog')
    expect(columnOf(moveBy(board, 'card-3', -1), 'card-3')).toBe('backlog')
    expect(columnOf(moveBy(board, 'card-3', -2), 'card-3')).toBe('doing')
    expect(columnOf(moveBy(board, 'card-3', 1), 'card-3')).toBe('review')
    expect(columnOf(moveBy(board, 'card-3', 2), 'card-3')).toBe('done')
    expect(columnOf(moveBy(board, 'card-3', 3), 'card-3')).toBe('doing')
  })
})

describe('counts', () => {
  it('counts cards per column', () => {
    expect(counts(seeded())).toEqual({ backlog: 2, doing: 1, review: 0, done: 0 })
  })
})

describe('history', () => {
  it('undoes and redoes a change', () => {
    let history = createHistory(emptyBoard())
    history = commit(history, addCard(history.present, { title: 'One' }))

    expect(Object.keys(history.present.cards)).toHaveLength(1)

    history = undo(history)
    expect(Object.keys(history.present.cards)).toHaveLength(0)

    history = redo(history)
    expect(Object.keys(history.present.cards)).toHaveLength(1)
  })

  it('does not record a no-op', () => {
    const history = createHistory(emptyBoard())
    const same = commit(history, history.present)

    expect(same).toBe(history)
    expect(same.past).toHaveLength(0)
  })

  it('clears the redo stack after a new change', () => {
    let history = createHistory(emptyBoard())
    history = commit(history, addCard(history.present, { title: 'One' }))
    history = undo(history)
    history = commit(history, addCard(history.present, { title: 'Two' }))

    expect(history.future).toHaveLength(0)
  })

  it('does nothing when there is nothing to undo', () => {
    const history = createHistory(emptyBoard())

    expect(undo(history)).toBe(history)
    expect(redo(history)).toBe(history)
  })

  it('keeps the history bounded', () => {
    let history = createHistory(emptyBoard())

    for (let index = 0; index < 100; index++) {
      history = commit(history, addCard(history.present, { title: `Card ${index}` }))
    }

    expect(history.past.length).toBeLessThanOrEqual(60)
  })
})

describe('serialize and deserialize', () => {
  it('round trips a board', () => {
    const board = seeded()
    const restored = deserialize(serialize(board))

    expect(restored.cards).toEqual(board.cards)
    expect(restored.columns).toEqual(board.columns)
    expect(restored.nextId).toBe(board.nextId)
  })

  it('rejects junk without throwing', () => {
    expect(deserialize('')).toBeNull()
    expect(deserialize('not json')).toBeNull()
    expect(deserialize('null')).toBeNull()
    expect(deserialize('{"cards":{}}')).toBeNull()
  })

  it('drops cards with no title and keeps the rest', () => {
    const restored = deserialize(JSON.stringify({
      cards: { 'card-1': { title: 'Keep' }, 'card-2': { notes: 'no title' } },
      columns: { backlog: ['card-1', 'card-2', 'card-404'], doing: [], review: [], done: [] },
      nextId: 3,
    }))

    expect(Object.keys(restored.cards)).toEqual(['card-1'])
    expect(restored.columns.backlog).toEqual(['card-1'])
  })

  it('keeps the next id above every existing card', () => {
    const restored = deserialize(JSON.stringify({
      cards: { 'card-7': { title: 'Seven' } },
      columns: { backlog: ['card-7'], doing: [], review: [], done: [] },
      nextId: 1,
    }))

    expect(restored.nextId).toBe(8)
  })
})

describe('sampleBoard', () => {
  it('starts with cards in every column that matter', () => {
    const board = sampleBoard()
    const totals = counts(board)

    expect(COLUMNS).toHaveLength(4)
    expect(totals.doing).toBeGreaterThan(0)
    expect(totals.done).toBeGreaterThan(0)
  })
})
