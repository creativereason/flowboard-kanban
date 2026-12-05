import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fake } from './fakeSupabase'
import { cardIn, column, dialog, dragTo, field, openBoard, queryCard } from './helpers'

beforeEach(() => {
  fake.seedBoard()
})

describe('loading cards', () => {
  it('shows each card in its own column, for this board only', async () => {
    fake.seedCard({ title: 'Plan', column_id: 'backlog' })
    fake.seedCard({ title: 'Build', column_id: 'in-progress' })
    fake.seedCard({ title: 'Check', column_id: 'in-review' })
    fake.seedCard({ title: 'Ship', column_id: 'done' })
    fake.seedCard({ title: 'Elsewhere', board_id: 'board-2' })
    await openBoard()

    expect(cardIn('Backlog', 'Plan')).toBeInTheDocument()
    expect(cardIn('In Progress', 'Build')).toBeInTheDocument()
    expect(cardIn('In Review', 'Check')).toBeInTheDocument()
    expect(cardIn('Done', 'Ship')).toBeInTheDocument()
    expect(queryCard('Elsewhere')).not.toBeInTheDocument()
  })

  it("shows a teammate's change when notified, and unsubscribes on leaving", async () => {
    const user = await openBoard()
    expect([...fake.channels].map((c) => c.filter)).toEqual(['board_id=eq.board-1'])

    fake.seedCard({ title: 'From a teammate' })
    act(() => fake.emit('cards'))
    expect(await screen.findByText('From a teammate')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'FlowBoard' }))
    await screen.findByRole('heading', { name: 'My Boards' })
    expect([...fake.channels].map((c) => c.table)).toEqual(['boards'])
  })
})

describe('creating a card', () => {
  it('saves trimmed values to this board and shows the card', async () => {
    const user = await openBoard()
    await user.click(screen.getByRole('button', { name: 'New card' }))
    await user.type(field('Name'), '  Draft FAQ  ')
    await user.type(field('Description'), '  Common questions  ')
    await user.type(field('Assignee'), '  Priya ')
    await user.selectOptions(field('Priority'), 'High')
    await user.type(field('Due Date'), '2026-04-02')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fake.writes).toEqual([
      {
        table: 'cards',
        op: 'insert',
        filters: {},
        values: {
          board_id: 'board-1',
          column_id: 'backlog',
          title: 'Draft FAQ',
          description: 'Common questions',
          assignee: 'Priya',
          priority: 'High',
          due_date: '2026-04-02',
        },
      },
    ])
    const card = cardIn('Backlog', 'Draft FAQ')
    expect(within(card).getByText('High')).toBeInTheDocument()
    expect(within(card).getByText('Priya')).toBeInTheDocument()
  })

  it("starts in the column whose 'Add card' button was used", async () => {
    const user = await openBoard()
    await user.click(within(column('In Review')).getByRole('button', { name: 'Add card' }))
    expect(field('Status')).toHaveValue('in-review')

    await user.type(field('Name'), 'Review layout')
    await user.type(field('Assignee'), 'Jo')
    await user.type(field('Due Date'), '2026-04-03')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(cardIn('In Review', 'Review layout')).toBeInTheDocument())
    expect(fake.writes[0].values).toMatchObject({ column_id: 'in-review', priority: 'Medium' })
  })

  it('does not save while required fields are empty', async () => {
    const user = await openBoard()
    await user.click(screen.getByRole('button', { name: 'New card' }))
    await user.type(field('Name'), 'Only a name')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(dialog('New card')).toBeInTheDocument()
    expect(fake.writes).toEqual([])
  })

  it('shows the card once when the realtime notice arrives before the save returns', async () => {
    const user = await openBoard()
    await user.click(screen.getByRole('button', { name: 'New card' }))
    await user.type(field('Name'), 'Only once')
    await user.type(field('Assignee'), 'Jo')
    await user.type(field('Due Date'), '2026-04-03')
    const release = fake.hold('cards', 'insert')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    // The row reaches the board through realtime first; the insert's response comes after.
    act(() => fake.emit('cards'))
    await screen.findByText('Only once', { selector: 'article p' })
    await act(async () => release())

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getAllByText('Only once', { selector: 'article p' })).toHaveLength(1)
  })
})

describe('editing a card', () => {
  beforeEach(() => {
    fake.seedCard({ id: 'c1', title: 'Write copy', description: 'Home page', column_id: 'in-progress' })
  })

  it('opens with the current values', async () => {
    const user = await openBoard()
    await user.click(cardIn('In Progress', 'Write copy'))

    expect(dialog('Edit card')).toBeInTheDocument()
    expect(field('Name')).toHaveValue('Write copy')
    expect(field('Description')).toHaveValue('Home page')
    expect(field('Assignee')).toHaveValue('Alex')
    expect(field('Status')).toHaveValue('in-progress')
    expect(field('Priority')).toHaveValue('Medium')
    expect(field('Due Date')).toHaveValue('2026-03-10')
  })

  it("saves the changes without sending the column, so a teammate's move survives", async () => {
    const user = await openBoard()
    await user.click(cardIn('In Progress', 'Write copy'))
    await user.clear(field('Name'))
    await user.type(field('Name'), 'Rewrite copy')
    await user.selectOptions(field('Priority'), 'Low')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(cardIn('In Progress', 'Rewrite copy')).toBeInTheDocument())
    expect(fake.writes).toHaveLength(1)
    expect(fake.writes[0]).toMatchObject({ table: 'cards', op: 'update', filters: { id: 'c1' } })
    expect(fake.writes[0].values).toEqual({
      title: 'Rewrite copy',
      description: 'Home page',
      assignee: 'Alex',
      priority: 'Low',
      due_date: '2026-03-10',
    })
  })

  it('opens from the keyboard', async () => {
    const user = await openBoard()
    for (const key of ['{Enter}', ' ']) {
      act(() => cardIn('In Progress', 'Write copy').focus())
      await user.keyboard(key)
      expect(dialog('Edit card')).toBeInTheDocument()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    }
  })

  it('writes nothing when cancelled without changes', async () => {
    const user = await openBoard()
    await user.click(cardIn('In Progress', 'Write copy'))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fake.writes).toEqual([])
  })
})

describe('moving a card', () => {
  beforeEach(() => {
    fake.seedCard({ id: 'c1', title: 'Write copy', column_id: 'backlog' })
  })

  it('moves by drag and drop, changing only the column', async () => {
    await openBoard()
    dragTo(cardIn('Backlog', 'Write copy'), 'Done')

    await waitFor(() => expect(cardIn('Done', 'Write copy')).toBeInTheDocument())
    expect(fake.writes).toEqual([{ table: 'cards', op: 'update', filters: { id: 'c1' }, values: { column_id: 'done' } }])
  })

  it('moves by changing the status in the dialog', async () => {
    const user = await openBoard()
    await user.click(cardIn('Backlog', 'Write copy'))
    await user.selectOptions(field('Status'), 'in-progress')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(cardIn('In Progress', 'Write copy')).toBeInTheDocument())
    expect(fake.writes[0].values).toMatchObject({ column_id: 'in-progress' })
  })

  it('writes nothing when dropped on its own column', async () => {
    await openBoard()
    dragTo(cardIn('Backlog', 'Write copy'), 'Backlog')
    expect(fake.writes).toEqual([])
  })

  it('shows an error and returns the card when the move fails', async () => {
    await openBoard()
    fake.failNext('cards', 'update')
    dragTo(cardIn('Backlog', 'Write copy'), 'Done')

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your change. Check your connection and try again.")
    await waitFor(() => expect(cardIn('Backlog', 'Write copy')).toBeInTheDocument())
  })
})

describe('deleting a card', () => {
  beforeEach(() => {
    fake.seedCard({ id: 'c1', title: 'Write copy' })
    fake.seedCard({ id: 'c2', title: 'Keep me' })
  })

  it('asks for confirmation, then deletes only that card', async () => {
    const user = await openBoard()
    await user.click(cardIn('Backlog', 'Write copy'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    expect(screen.getByRole('group', { name: "Delete this card? This can't be undone." })).toBeInTheDocument()
    expect(fake.writes).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    await waitFor(() => expect(queryCard('Write copy')).not.toBeInTheDocument())
    expect(queryCard('Keep me')).toBeInTheDocument()
    expect(fake.writes).toEqual([{ table: 'cards', op: 'delete', filters: { id: 'c1' }, values: undefined }])
    expect(fake.tables.cards.map((c) => c.id)).toEqual(['c2'])
  })

  it('keeps the card when the confirmation is cancelled', async () => {
    const user = await openBoard()
    await user.click(cardIn('Backlog', 'Write copy'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(dialog('Edit card')).toBeInTheDocument()
    expect(queryCard('Write copy')).toBeInTheDocument()
    expect(fake.writes).toEqual([])
  })

  it('shows an error and brings the card back when deleting fails', async () => {
    const user = await openBoard()
    fake.failNext('cards', 'delete', { code: '42501', message: 'permission denied for table cards' })
    await user.click(cardIn('Backlog', 'Write copy'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("You don't have permission to do that.")
    await waitFor(() => expect(queryCard('Write copy')).toBeInTheDocument())
  })
})
