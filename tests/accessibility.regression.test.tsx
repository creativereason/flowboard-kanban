/**
 * Locks in accessibility Phase 1: dialogs and focus. jsdom has no real modal behaviour,
 * so keeping focus inside a dialog is covered only by checking that showModal() is used.
 */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fake } from './fakeSupabase'
import { cardIn, clickBackdrop, column, dialog, field, openBoard, renderApp } from './helpers'

const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  fake.seedBoard()
  fake.seedCard({ id: 'c1', title: 'Write copy' })
})

async function openCard() {
  const user = await openBoard()
  await user.click(cardIn('Backlog', 'Write copy'))
  return user
}

describe('dialogs', () => {
  it('are native modal dialogs, named by their title', async () => {
    await openCard()
    expect(dialog('Edit card').tagName).toBe('DIALOG')
    expect(dialog('Edit card')).toHaveAttribute('data-modal', 'true') // set by showModal()
  })

  it('put focus in the first field', async () => {
    await openCard()
    expect(field('Name')).toHaveFocus()
  })

  it('reopen if the browser forces them closed', async () => {
    await openCard()
    const element = dialog('Edit card') as HTMLDialogElement
    await act(async () => element.close())
    expect(element.open).toBe(true)
  })

  it('treat a cancel request, such as the Android back gesture, like Escape', async () => {
    const user = await openCard()
    await user.type(field('Name'), '!')
    const event = new Event('cancel', { cancelable: true })
    act(() => void dialog('Edit card').dispatchEvent(event))

    expect(event.defaultPrevented).toBe(true)
    expect(button('Keep editing')).toHaveFocus()
  })

  it('ignore Escape while text is being composed', async () => {
    await openCard()
    fireEvent.keyDown(field('Name'), { key: 'Escape', isComposing: true })
    expect(dialog('Edit card')).toBeInTheDocument()
  })

  it('close on a completed backdrop click, not on mouse-down', async () => {
    await openCard()
    fireEvent.mouseDown(dialog('Edit card'))
    expect(dialog('Edit card')).toBeInTheDocument()
    fireEvent.mouseUp(dialog('Edit card'))
    fireEvent.click(dialog('Edit card'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('stay open when a drag starts or ends inside the panel', async () => {
    await openCard()
    const backdrop = dialog('Edit card')

    fireEvent.mouseDown(field('Name'))
    fireEvent.mouseUp(backdrop)
    fireEvent.click(backdrop)
    expect(backdrop).toBeInTheDocument()

    fireEvent.mouseDown(backdrop)
    fireEvent.mouseUp(field('Name'))
    fireEvent.click(backdrop)
    expect(backdrop).toBeInTheDocument()

    clickBackdrop(backdrop)
    expect(backdrop).not.toBeInTheDocument()
  })
})

describe('Escape and confirmations', () => {
  it('Escape dismisses the delete question before it closes the dialog', async () => {
    const user = await openCard()
    await user.click(button('Delete card'))
    await user.keyboard('{Escape}')
    expect(dialog('Edit card')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('focus the safe choice and describe it with the question', async () => {
    const user = await openCard()
    await user.click(button('Delete card'))
    expect(button('Cancel')).toHaveFocus()
    expect(button('Cancel')).toHaveAccessibleDescription("Delete this card? This can't be undone.")
  })

  it('Save is unavailable while a confirmation is open', async () => {
    const user = await openCard()
    await user.click(button('Delete card'))
    expect(screen.getByRole('button', { name: 'Save', hidden: true })).toBeDisabled()
  })
})

describe('focus returns', () => {
  it('to the card after closing without changes', async () => {
    const user = await openCard()
    await user.keyboard('{Escape}')
    expect(cardIn('Backlog', 'Write copy')).toHaveFocus()
  })

  it('to "Delete card" after cancelling the delete question', async () => {
    const user = await openCard()
    await user.click(button('Delete card'))
    await user.click(button('Cancel'))
    expect(button('Delete card')).toHaveFocus()
  })

  it('to the field in use after "Keep editing"', async () => {
    const user = await openCard()
    await user.type(field('Assignee'), 'andra')
    await user.keyboard('{Escape}')
    await user.click(button('Keep editing'))
    expect(field('Assignee')).toHaveFocus()
  })

  it('to the form after a failed save', async () => {
    const user = await openCard()
    fake.failNext('cards', 'update')
    const release = fake.hold('cards', 'update')
    await user.type(field('Assignee'), 'andra{Enter}')
    // A browser drops focus from disabled fields; jsdom does not, so move it away.
    act(() => button('Close').focus())
    await act(async () => release())

    await screen.findByRole('alert')
    expect(field('Assignee')).toHaveFocus()
  })

  it('to the saved card, even after it changed column', async () => {
    const user = await openCard()
    await user.selectOptions(field('Status'), 'done')
    await user.click(button('Save'))
    await waitFor(() => expect(cardIn('Done', 'Write copy')).toHaveFocus())
  })

  it('to a newly created card', async () => {
    const user = await openBoard()
    await user.click(button('New card'))
    await user.type(field('Name'), 'Fresh')
    await user.type(field('Assignee'), 'Jo')
    await user.type(field('Due Date'), '2026-04-03')
    await user.click(button('Save'))
    await waitFor(() => expect(cardIn('Backlog', 'Fresh')).toHaveFocus())
  })

  it("to the column's \"Add card\" after a delete", async () => {
    const user = await openCard()
    await user.click(button('Delete card'))
    await user.click(button('Yes, delete'))
    await waitFor(() => expect(within(column('Backlog')).getByRole('button', { name: 'Add card' })).toHaveFocus())
  })

  it('to "New Board" after closing the board dialog', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.keyboard('{Escape}')
    expect(button('New Board')).toHaveFocus()
  })
})
