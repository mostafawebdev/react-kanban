import { useCallback, useEffect, useRef, useState } from 'react'
import {
  COLUMNS,
  STORAGE_KEY,
  addCard,
  commit,
  createHistory,
  deleteCard,
  deserialize,
  moveBy,
  moveCard,
  redo,
  sampleBoard,
  serialize,
  undo,
  updateCard,
} from './lib/board.js'
import Column from './components/Column.jsx'
import CardEditor from './components/CardEditor.jsx'

function loadHistory() {
  try {
    const saved = deserialize(window.localStorage.getItem(STORAGE_KEY))
    if (saved) return createHistory(saved)
  } catch {
    // A browser with storage turned off still gets a board.
  }

  return createHistory(sampleBoard())
}

export default function App() {
  const [history, setHistory] = useState(loadHistory)
  const [editing, setEditing] = useState(null)
  const [dragging, setDragging] = useState(null)
  const board = history.present
  const firstSave = useRef(true)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialize(board))
    } catch {
      // Ignore quota or privacy-mode failures.
    }
  }, [board])

  const apply = useCallback((next) => setHistory((current) => commit(current, next)), [])

  useEffect(() => {
    function onKey(event) {
      const meta = event.metaKey || event.ctrlKey

      if (!meta || event.key.toLowerCase() !== 'z') return

      event.preventDefault()
      setHistory((current) => (event.shiftKey ? redo(current) : undo(current)))
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function dropOnCard(draggedId, columnId, position) {
    if (!draggedId) return
    apply(moveCard(board, draggedId, columnId, position))
    setDragging(null)
  }

  function dropOnColumn(columnId) {
    if (!dragging) return
    apply(moveCard(board, dragging, columnId))
    setDragging(null)
  }

  const editingCard = editing ? board.cards[editing] : null

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <h1>Kanban</h1>
            <p className="tagline">Drag, drop, undo. Everything stays in this browser.</p>
          </div>
        </div>

        <div className="tools">
          <button type="button" onClick={() => setHistory((current) => undo(current))} disabled={history.past.length === 0}>
            Undo
          </button>
          <button type="button" onClick={() => setHistory((current) => redo(current))} disabled={history.future.length === 0}>
            Redo
          </button>
          <span className="hint">Ctrl+Z</span>
        </div>
      </header>

      <p className="notice">
        Demo board with invented tasks. It is saved in your browser only: nothing is uploaded, and a different browser starts
        from the sample cards.
      </p>

      <main className="board">
        {COLUMNS.map((column, index) => (
          <Column
            key={column.id}
            column={column}
            index={index}
            cards={board.columns[column.id].map((id) => board.cards[id]).filter(Boolean)}
            onAdd={(columnId, title) => apply(addCard(board, { title, column: columnId }))}
            onEdit={(id) => setEditing(id)}
            onDelete={(id) => apply(deleteCard(board, id))}
            onMove={(id, direction) => apply(moveBy(board, id, direction))}
            onDragStart={(id) => setDragging(id)}
            onDropOnCard={dropOnCard}
            onDropOnColumn={dropOnColumn}
          />
        ))}
      </main>

      <footer>
        <span>Built by Mostafa Ahmed. MIT licensed.</span>
        <span>
          {Object.keys(board.cards).length} cards &middot; {history.past.length} steps to undo
        </span>
      </footer>

      {editingCard && (
        <CardEditor
          card={editingCard}
          onSave={(id, patch) => {
            apply(updateCard(board, id, patch))
            setEditing(null)
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  )
}
