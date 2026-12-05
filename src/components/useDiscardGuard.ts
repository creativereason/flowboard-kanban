import { useState } from 'react'

/** Routes every "close this dialog" request through an unsaved-changes check. */
export function useDiscardGuard(dirty: boolean, saving: boolean, onClose: () => void) {
  const [discarding, setDiscarding] = useState(false)

  const requestClose = () => {
    if (saving) return
    if (dirty) setDiscarding(true)
    else onClose()
  }

  return { discarding, requestClose, keepEditing: () => setDiscarding(false) }
}
