import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { fake } from './fakeSupabase'

// Every test gets the in-memory stand-in instead of the real client.
vi.mock('../src/lib/supabase', async () => {
  const { fake } = await import('./fakeSupabase')
  return { supabase: fake.client }
})

// Second line of defence: any attempt to reach the network fails the test.
let networkAttempts: string[] = []

beforeEach(() => {
  fake.reset()
  networkAttempts = []
  vi.stubGlobal('fetch', async (input: unknown) => {
    networkAttempts.push(String(input))
    throw new Error(`Network access in a test: ${String(input)}`)
  })
  vi.stubGlobal(
    'WebSocket',
    class {
      constructor(url: string) {
        networkAttempts.push(url)
        throw new Error(`Network access in a test: ${url}`)
      }
    },
  )
})

afterEach(() => {
  cleanup()
  expect(networkAttempts).toEqual([])
})

// jsdom has <dialog> but not its methods. This covers what the app relies on.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
    this.dataset.modal = 'true'
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.removeAttribute('open')
    delete this.dataset.modal
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  }
}
