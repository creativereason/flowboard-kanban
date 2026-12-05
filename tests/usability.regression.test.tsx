/** Locks in the fixes from "Keep dialogs from losing work and add loading and retry states". */
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fake } from './fakeSupabase'
import { cardIn, clickBackdrop, dialog, field, openBoard, queryCard, renderApp } from './helpers'

const question = () => screen.queryByRole('group', { name: 'Discard your unsaved changes?' })

async function dirtyNewCard() {
  fake.seedBoard()
  const user = await openBoard()
  await user.click(screen.getByRole('button', { name: 'New card' }))
  await user.type(field('Name'), 'Half-written')
  return user
}

describe('unsaved changes', () => {
  const closers = {
    Escape: (user: Awaited<ReturnType<typeof dirtyNewCard>>) => user.keyboard('{Escape}'),
    'the close button': (user: Awaited<ReturnType<typeof dirtyNewCard>>) => user.click(screen.getByRole('button', { name: 'Close' })),
    Cancel: (user: Awaited<ReturnType<typeof dirtyNewCard>>) => user.click(screen.getByRole('button', { name: 'Cancel' })),
    'the backdrop': async () => clickBackdrop(dialog('New card')),
  }

  for (const [name, close] of Object.entries(closers)) {
    it(`asks before discarding on ${name}`, async () => {
      const user = await dirtyNewCard()
      await close(user)

      expect(question()).toBeInTheDocument()
      expect(field('Name')).toHaveValue('Half-written')
    })
  }

  it('keeps the text on "Keep editing" and drops it on "Discard"', async () => {
    const user = await dirtyNewCard()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(question()).not.toBeInTheDocument()
    expect(field('Name')).toHaveValue('Half-written')

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fake.writes).toEqual([])
  })

  it('protects a half-typed board name', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(field('Board name'), 'Roadmap')
    await user.keyboard('{Escape}')

    expect(question()).toBeInTheDocument()
    expect(field('Board name')).toHaveValue('Roadmap')
  })
})

describe('saving', () => {
  async function fillCard() {
    const user = await dirtyNewCard()
    await user.type(field('Assignee'), 'Jo')
    await user.type(field('Due Date'), '2026-04-03')
    return user
  }

  it('keeps the dialog and the typed text when a save fails, and can retry', async () => {
    const user = await fillCard()
    fake.failNext('cards', 'insert')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save. Check your connection and try again.")
    expect(field('Name')).toHaveValue('Half-written')
    expect(queryCard('Half-written')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(cardIn('Backlog', 'Half-written')).toBeInTheDocument())
  })

  it('sends one request and cannot be closed while saving', async () => {
    const user = await fillCard()
    const release = fake.hold('cards', 'insert')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const busy = screen.getByRole('button', { name: 'Saving…' })
    expect(busy).toBeDisabled()
    expect(field('Name')).toBeDisabled()
    fireEvent.submit(busy.closest('form')!)
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    clickBackdrop(dialog('New card'))
    expect(dialog('New card')).toBeInTheDocument()
    expect(question()).not.toBeInTheDocument()
    expect(fake.writes).toHaveLength(1)

    await act(async () => release())
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('creates a board with a trimmed name and opens it', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(field('Board name'), '  Roadmap  ')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(await screen.findByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Roadmap')
    expect(fake.writes).toEqual([{ table: 'boards', op: 'insert', filters: {}, values: { name: 'Roadmap' } }])
  })

  it('will not create a board named only with spaces', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(field('Board name'), '   ')
    expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled()
  })

  it('keeps the board name when creating fails', async () => {
    const user = renderApp()
    fake.failNext('boards', 'insert')
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(field('Board name'), 'Roadmap')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't create the board.")
    expect(field('Board name')).toHaveValue('Roadmap')
  })
})

describe('loading and retry states', () => {
  it('says it is loading boards, not that there are none', async () => {
    const release = fake.hold('boards', 'select')
    renderApp()
    expect(await screen.findByText('Loading boards…')).toHaveAttribute('role', 'status')
    expect(screen.queryByText(/No boards yet/)).not.toBeInTheDocument()

    await act(async () => release())
    expect(await screen.findByText(/No boards yet/)).toBeInTheDocument()
  })

  it('offers a retry when the board list fails', async () => {
    fake.seedBoard()
    fake.failNext('boards', 'select')
    const user = renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load boards.")
    expect(screen.queryByText(/No boards yet/)).not.toBeInTheDocument()

    fake.tables.boards[0].name = 'Back again'
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Back again')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('disables "New card" until cards load, and offers a retry if they fail', async () => {
    fake.seedBoard()
    fake.seedCard({ title: 'Arrived' })
    fake.failNext('cards', 'select')
    const user = renderApp('/boards/board-1')

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load cards.")
    expect(screen.getByRole('button', { name: 'New card' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Arrived')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New card' })).toBeEnabled()
  })

  it('offers a retry when the board itself fails', async () => {
    fake.seedBoard()
    fake.failNext('boards', 'select')
    const user = renderApp('/boards/board-1')
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load this board.")

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Website Launch')
  })

  it('says when a board does not exist', async () => {
    renderApp('/boards/missing')
    expect(await screen.findByText(/Board not found/)).toBeInTheDocument()
  })

  it('does not flash the sign-in form while the session is being checked', async () => {
    let answer!: () => void
    fake.auth.getSession.mockImplementationOnce(
      () => new Promise((resolve) => (answer = () => resolve({ data: { session: fake.session }, error: null }))),
    )
    renderApp()
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()

    await act(async () => answer())
    expect(await screen.findByRole('heading', { name: 'My Boards' })).toBeInTheDocument()
  })
})
