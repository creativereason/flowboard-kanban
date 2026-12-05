import { useEffect, useId, type ReactNode } from 'react'
import { CloseIcon } from './icons'
import s from './ModalShell.module.css'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** 448 for small modals (Create Board), 512 for card modal */
  width?: 448 | 512
  /** Called on Escape before closing; return true to swallow the event. */
  onEscape?: () => boolean
}

export default function ModalShell({ title, onClose, children, width = 448, onEscape }: Props) {
  const titleId = useId()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (onEscape?.()) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onEscape])

  return (
    <div className={s.overlay} onMouseDown={onClose}>
      <div
        className={s.panel}
        style={{ maxWidth: width }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className={s.header}>
          <h2 id={titleId} className="text-heading-xl">{title}</h2>
          <button type="button" className={s.close} aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
