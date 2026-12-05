/** Locks in the fixes from "Tighten database permissions and add input limits and security headers". */
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { friendlyError } from '../src/lib/errors'
import { LIMITS } from '../src/types'
import { fake } from './fakeSupabase'
import { field, openBoard, renderApp } from './helpers'

describe('error messages', () => {
  it.each([
    [{ message: 'TypeError: Failed to fetch' }, 'Check your connection and try again.'],
    [{ code: '23514', message: 'violates check constraint "boards_name_length"' }, 'Some of the text is too long or not allowed.'],
    [{ code: '42501', message: 'permission denied for table cards' }, "You don't have permission to do that."],
    [{ code: '42P01', message: 'relation "public.secret" does not exist' }, 'Something went wrong. Please try again.'],
    [undefined, 'Something went wrong. Please try again.'],
  ])('turns %o into a safe message', (error, expected) => {
    expect(friendlyError(error)).toBe(expected)
  })

  it('never shows database details on screen', async () => {
    fake.failNext('boards', 'select', { code: 'XX000', message: 'relation "public.boards" is broken' })
    fake.failNext('boards', 'select', { code: 'XX000', message: 'relation "public.boards" is broken' })
    renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(document.body).not.toHaveTextContent('public.boards')
  })
})

describe('input limits', () => {
  it('apply to every card field', async () => {
    fake.seedBoard()
    const user = await openBoard()
    await user.click(screen.getByRole('button', { name: 'New card' }))
    expect(field('Name')).toHaveAttribute('maxlength', String(LIMITS.cardTitle))
    expect(field('Description')).toHaveAttribute('maxlength', String(LIMITS.cardDescription))
    expect(field('Assignee')).toHaveAttribute('maxlength', String(LIMITS.assignee))
  })

  it('apply to the board name', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    expect(field('Board name')).toHaveAttribute('maxlength', String(LIMITS.boardName))
  })
})

describe('sign-up', () => {
  it('requires 8 characters for a new password, without blocking existing sign-ins', async () => {
    fake.session = null
    const user = renderApp()
    expect(await screen.findByLabelText('Password')).not.toHaveAttribute('minlength')

    await user.click(screen.getByRole('tab', { name: 'Sign up' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8')
  })

  it('sends the credentials to Supabase auth only', async () => {
    fake.session = null
    const user = renderApp()
    await user.type(await screen.findByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'not-a-real-password{Enter}')
    expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'sam@example.com', password: 'not-a-real-password' })
    expect(fake.writes).toEqual([])
  })

  it('returns to the sign-in form after signing out', async () => {
    const user = renderApp()
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
  })
})
