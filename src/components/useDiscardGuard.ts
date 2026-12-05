import { useState } from 'react'
import { useReturnFocus } from './useReturnFocus'

/** Routes every "close this dialog" request through an unsaved-changes check. */
export function useDiscardGuard(dirty: boolean, saving: boolean, onClose: () => void) {
  const [discarding, setDiscarding] = useState(false)
  const rememberFocus = useReturnFocus(discarding)

  const requestClose = () => {
    if (saving) return
    if (!dirty) return onClose()
    if (!discarding) rememberFocus()
    setDiscarding(true)
  }

  return { discarding, requestClose, keepEditing: () => setDiscarding(false) }
}
