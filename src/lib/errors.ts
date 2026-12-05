/** Turns a database or network error into a message that doesn't expose internals. */
export function friendlyError(error: unknown): string {
  const { code = '', message = '' } = (error ?? {}) as { code?: string; message?: string }
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Check your connection and try again.'
  if (code === '23514') return 'Some of the text is too long or not allowed.'
  if (code === '42501') return "You don't have permission to do that."
  return 'Something went wrong. Please try again.'
}
