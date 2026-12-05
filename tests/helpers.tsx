import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'

export function renderApp(path = '/') {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return user
}

/** Opens the seeded board and waits for its cards. */
export async function openBoard() {
  const user = renderApp('/boards/board-1')
  await screen.findByRole('region', { name: 'Backlog' })
  await screen.findByRole('button', { name: 'New card' })
  return user
}

export const column = (name: string) => screen.getByRole('region', { name })
export const cardIn = (columnName: string, title: string) => within(column(columnName)).getByText(title).closest('article')!
export const queryCard = (title: string) => screen.queryByText(title, { selector: 'article p' })
export const dialog = (name: string) => screen.getByRole('dialog', { name })
export const field = (label: string) => screen.getByLabelText(label, { selector: 'input, textarea, select' })

export function dragTo(card: HTMLElement, columnName: string) {
  const data = new Map<string, string>()
  const dataTransfer = {
    setData: (type: string, value: string) => data.set(type, value),
    getData: (type: string) => data.get(type) ?? '',
    effectAllowed: '',
    dropEffect: '',
  }
  fireEvent.dragStart(card, { dataTransfer })
  fireEvent.dragOver(column(columnName), { dataTransfer })
  fireEvent.drop(column(columnName), { dataTransfer })
}

/** A full click on the dimmed area around a dialog. */
export function clickBackdrop(element: HTMLElement) {
  fireEvent.mouseDown(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}
