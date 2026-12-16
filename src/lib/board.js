// The board is plain data and pure functions. No React in here, so the rules can
// be tested on their own and the UI only decides when to call them.

export const COLUMNS = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'doing', title: 'In progress' },
  { id: 'review', title: 'Review' },
  { id: 'done', title: 'Done' },
];

export const STORAGE_KEY = 'kanban.board.v1';
const HISTORY_LIMIT = 60;

export function emptyBoard() {
  return {
    cards: {},
    columns: Object.fromEntries(COLUMNS.map((column) => [column.id, []])),
    nextId: 1,
  };
}

export function columnIds() {
  return COLUMNS.map((column) => column.id);
}

export function addCard(board, { title, notes = '', column = 'backlog' }) {
  const clean = String(title || '').trim();

  if (clean === '') {
    return board;
  }

  if (!board.columns[column]) {
    return board;
  }

  const id = `card-${board.nextId}`;

  return {
    cards: {
      ...board.cards,
      [id]: { id, title: clean, notes: String(notes || '').trim() },
    },
    columns: {
      ...board.columns,
      [column]: [...board.columns[column], id],
    },
    nextId: board.nextId + 1,
  };
}

export function updateCard(board, id, patch) {
  const card = board.cards[id];

  if (!card) {
    return board;
  }

  const title = patch.title === undefined ? card.title : String(patch.title).trim();

  if (title === '') {
    return board;
  }

  return {
    ...board,
    cards: {
      ...board.cards,
      [id]: { ...card, ...patch, title, notes: (patch.notes ?? card.notes).trim() },
    },
  };
}

export function deleteCard(board, id) {
  if (!board.cards[id]) {
    return board;
  }

  const cards = { ...board.cards };
  delete cards[id];

  const columns = Object.fromEntries(
    Object.entries(board.columns).map(([column, ids]) => [column, ids.filter((cardId) => cardId !== id)]),
  );

  return { ...board, cards, columns };
}

/**
 * Moves a card into a column at a position. The card is removed from wherever it
 * was first, so moving inside the same column works too.
 */
export function moveCard(board, id, toColumn, toIndex = null) {
  if (!board.cards[id] || !board.columns[toColumn]) {
    return board;
  }

  const fromColumn = Object.keys(board.columns).find((column) => board.columns[column].includes(id));

  if (!fromColumn) {
    return board;
  }

  const withoutCard = Object.fromEntries(
    Object.entries(board.columns).map(([column, ids]) => [column, ids.filter((cardId) => cardId !== id)]),
  );

  const target = [...withoutCard[toColumn]];
  const index = toIndex === null ? target.length : Math.max(0, Math.min(toIndex, target.length));
  target.splice(index, 0, id);

  return {
    ...board,
    columns: { ...withoutCard, [toColumn]: target },
  };
}

export function moveBy(board, id, direction) {
  const fromColumn = Object.keys(board.columns).find((column) => board.columns[column].includes(id));

  if (!fromColumn) {
    return board;
  }

  const position = columnIds().indexOf(fromColumn);
  const target = columnIds()[position + direction];

  if (!target) {
    return board;
  }

  return moveCard(board, id, target);
}

export function columnOf(board, id) {
  return Object.keys(board.columns).find((column) => board.columns[column].includes(id)) || null;
}

export function counts(board) {
  return Object.fromEntries(
    Object.entries(board.columns).map(([column, ids]) => [column, ids.length]),
  );
}

/* history ---------------------------------------------------------------- */

export function createHistory(board = emptyBoard()) {
  return { past: [], present: board, future: [] };
}

export function commit(history, next) {
  if (next === history.present) {
    return history;
  }

  return {
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
  };
}

export function undo(history) {
  if (history.past.length === 0) {
    return history;
  }

  const previous = history.past[history.past.length - 1];

  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future].slice(0, HISTORY_LIMIT),
  };
}

export function redo(history) {
  if (history.future.length === 0) {
    return history;
  }

  const [next, ...rest] = history.future;

  return {
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: rest,
  };
}

/* persistence ------------------------------------------------------------ */

export function serialize(board) {
  return JSON.stringify(board);
}

/**
 * Anything read back from localStorage is untrusted: a stale or hand-edited value
 * must not break the board, so the shape is checked and unknown ids are dropped.
 */
export function deserialize(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return null;
  }

  let parsed;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || !parsed.cards || !parsed.columns) {
    return null;
  }

  const board = emptyBoard();
  let highest = 0;

  for (const [id, card] of Object.entries(parsed.cards)) {
    if (!card || typeof card.title !== 'string') continue;

    const column = columnIds().includes(card.column) ? card.column : null;
    board.cards[id] = {
      id,
      title: card.title,
      notes: typeof card.notes === 'string' ? card.notes : '',
    };

    const match = /^card-(\d+)$/.exec(id);
    if (match) {
      highest = Math.max(highest, Number(match[1]));
    }

    if (column) {
      board.columns[column].push(id);
    }
  }

  for (const column of columnIds()) {
    const saved = Array.isArray(parsed.columns[column]) ? parsed.columns[column] : [];

    for (const id of saved) {
      if (!board.cards[id]) continue;
      if (board.columns[column].includes(id)) continue;
      board.columns[column].push(id);
    }
  }

  board.nextId = Math.max(Number(parsed.nextId) || 0, highest + 1);

  return board;
}

export function sampleBoard() {
  let board = emptyBoard();
  const seed = [
    ['Wire the board to localStorage', 'doing', 'Persist on every change, load once on boot.'],
    ['Undo for the last move', 'doing', 'Keep a bounded history, not the whole session.'],
    ['Drag between columns', 'review', 'HTML5 drag events, plus buttons for the keyboard.'],
    ['Card editor', 'backlog', 'Title and a note, inline.'],
    ['Empty state', 'backlog', 'A board with no cards should still explain itself.'],
    ['Ship the demo', 'done', 'Static build, no server.'],
  ];

  for (const [title, column, notes] of seed) {
    board = addCard(board, { title, notes, column });
  }

  return board;
}
