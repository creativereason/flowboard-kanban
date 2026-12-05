/** SEO Phase 1 moved the app under /app. This starts the real entry point there. */
import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'

it('runs the app under /app', async () => {
  window.history.pushState({}, '', '/app')
  document.body.innerHTML = '<div id="root"></div>'
  await import('../src/main')

  expect(await screen.findByRole('heading', { name: 'My Boards' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Boards' })).toHaveAttribute('href', '/app')
})
