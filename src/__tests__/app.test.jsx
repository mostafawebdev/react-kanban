import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import App from '../App.jsx'
import { STORAGE_KEY } from '../lib/board.js'

describe('the board', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('starts from the sample cards when storage is empty', () => {
    render(<App />)

    expect(screen.getByText('Wire the board to localStorage')).toBeInTheDocument()
    expect(screen.getByText('Ship the demo')).toBeInTheDocument()
  })

  it('moves a card right with the arrow button and counts it in the new column', () => {
    render(<App />)

    const backlog = screen.getByRole('region', { name: 'Backlog' })
    const doing = screen.getByRole('region', { name: 'In progress' })

    expect(within(backlog).getByText('Card editor')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Move Card editor right'))

    expect(within(doing).getByText('Card editor')).toBeInTheDocument()
    expect(within(backlog).queryByText('Card editor')).not.toBeInTheDocument()
  })

  it('undoes a move', () => {
    render(<App />)

    fireEvent.click(screen.getByLabelText('Move Card editor right'))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

    const backlog = screen.getByRole('region', { name: 'Backlog' })
    expect(within(backlog).getByText('Card editor')).toBeInTheDocument()
  })

  it('adds a card from the column form', () => {
    render(<App />)

    const done = screen.getByRole('region', { name: 'Done' })
    fireEvent.change(within(done).getByPlaceholderText('Add a card'), { target: { value: 'Write the readme' } })
    fireEvent.click(within(done).getByRole('button', { name: '+' }))

    expect(within(done).getByText('Write the readme')).toBeInTheDocument()
  })

  it('deletes a card', () => {
    render(<App />)

    fireEvent.click(screen.getByLabelText('Delete Empty state'))

    expect(screen.queryByText('Empty state')).not.toBeInTheDocument()
  })

  it('saves the board to local storage', () => {
    render(<App />)

    fireEvent.click(screen.getByLabelText('Move Card editor right'))

    const saved = window.localStorage.getItem(STORAGE_KEY)
    expect(saved).toContain('Card editor')
    expect(JSON.parse(saved).columns.doing).toContain('card-4')
  })

  it('edits a card title through the editor', () => {
    render(<App />)

    fireEvent.click(within(screen.getByRole('region', { name: 'Backlog' })).getAllByRole('button', { name: 'Edit' })[0])

    const dialog = screen.getByRole('dialog', { name: 'Edit card' })
    const field = within(dialog).getByLabelText('Title')
    fireEvent.change(field, { target: { value: 'Renamed card' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(screen.getByText('Renamed card')).toBeInTheDocument()
  })
})
