import { useState } from 'react'

export default function Card({ card, columnIndex, isFirst, isLast, onEdit, onDelete, onMove, onDragStart, onDropOn }) {
  const [over, setOver] = useState(false)

  return (
    <article
      className={`card${over ? ' is-over' : ''}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', card.id)
        onDragStart(card.id)
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.stopPropagation()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        event.stopPropagation()
        setOver(false)
        onDropOn(card.id)
      }}
    >
      <h3>{card.title}</h3>
      {card.notes && <p>{card.notes}</p>}

      <div className="card-actions">
        <button type="button" onClick={() => onMove(-1)} disabled={columnIndex === 0} aria-label={`Move ${card.title} left`}>
          &larr;
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={columnIndex === 3} aria-label={`Move ${card.title} right`}>
          &rarr;
        </button>
        <button type="button" className="link" onClick={() => onEdit(card.id)}>
          Edit
        </button>
        <button type="button" className="link danger" onClick={() => onDelete(card.id)} aria-label={`Delete ${card.title}`}>
          Delete
        </button>
      </div>
    </article>
  )
}
