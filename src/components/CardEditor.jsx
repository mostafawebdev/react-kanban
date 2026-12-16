import { useState } from 'react'

export default function CardEditor({ card, onSave, onCancel }) {
  const [title, setTitle] = useState(card.title)
  const [notes, setNotes] = useState(card.notes || '')

  function submit(event) {
    event.preventDefault()

    if (title.trim() === '') return

    onSave(card.id, { title, notes })
  }

  return (
    <div className="editor-backdrop" role="dialog" aria-modal="true" aria-label="Edit card">
      <form className="editor" onSubmit={submit}>
        <h2>Edit card</h2>

        <label>
          <span>Title</span>
          <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} autoFocus />
        </label>

        <label>
          <span>Note</span>
          <textarea rows="3" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </label>

        <div className="editor-actions">
          <button type="submit" className="primary">Save</button>
          <button type="button" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
