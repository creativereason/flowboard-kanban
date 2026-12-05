import { useEffect, useRef } from 'react'

/**
 * For a temporary state such as a confirmation or a save in progress: call the returned
 * function just before entering it, and focus goes back to that element once `active` ends.
 */
export function useReturnFocus(active: boolean) {
  const target = useRef<HTMLElement | null>(null)
  const wasActive = useRef(false)

  useEffect(() => {
    if (wasActive.current && !active) target.current?.focus()
    wasActive.current = active
  }, [active])

  return (element = document.activeElement as HTMLElement | null) => {
    target.current = element
  }
}
