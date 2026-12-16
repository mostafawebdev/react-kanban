import { useState } from 'react'
import Card from './Card.jsx'

export default function Column({
  column,
  index,
  cards,
  onAdd,
  onEdit,
  onDelete,
  onMove,
  onDragStart,
  onDropOnCard,
  onDropOnColumn,
}) {
  const [draft, setDraft] = useState('')
  const [over, setOver] = useState(false)

  function submit(event) {
    event.preventDefault()
    const title = draft.trim()

    if (title === '') return

    onAdd(column.id, title)
    setDraft('')
  }

  return (
    <section
      className={`column${over ? ' is-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        onDropOnColumn(column.id)
      }}
      aria-label={column.title}
    >
      <header>
        <h2>{column.title}</h2>
        <span className="count">{cards.length}</span>
      </header>

      <div className="cards">
        {cards.map((card, position) => (
          <Card
            key={card.id}
            card={card}
            columnIndex={index}
            isFirst={position === 0}
            isLast={position === cards.length - 1}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={(direction) => onMove(card.id, direction)}
            onDragStart={onDragStart}
            onDropOn={(draggedId) => onDropOnCard(draggedId, column.id, position)}
          />
        ))}
        {cards.length === 0 && <p className="empty">Drop a card here, or add one.</p>}
      </div>

      <form className="add" onSubmit={submit}>
        <label className="visually-hidden" htmlFor={`add-${column.id}`}>
          New card in {column.title}
        </label>
        <input
          id={`add-${column.id}`}
          type="text"
          placeholder="Add a card"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">+</button>
      </form>
    </section>
  )
}
