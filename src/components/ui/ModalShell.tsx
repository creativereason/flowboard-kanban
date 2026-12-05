import { useEffect, useId, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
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

/**
 * Modal dialog. The browser keeps focus inside and makes the page behind inert.
 * Mark the field that should receive focus on open with `data-autofocus`.
 */
export default function ModalShell({ title, onClose, children, width = 448, onEscape }: Props) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const releasedBackdrop = useRef(false)

  useLayoutEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement as HTMLElement | null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  const escape = () => {
    if (onEscape?.()) return
    onClose()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return
      e.preventDefault() // closing is decided here, not by the browser
      escape()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onBackdrop = (e: MouseEvent) => e.target === e.currentTarget

  return (
    <dialog
      ref={ref}
      className={s.overlay}
      aria-labelledby={titleId}
      // Close requests that don't come from the keyboard, such as the Android back gesture
      onCancel={(e) => {
        e.preventDefault()
        escape()
      }}
      // The browser can force a close; stay open for as long as the parent renders this
      onClose={() => {
        if (ref.current && !ref.current.open) ref.current.showModal()
      }}
      onMouseDown={(e) => {
        pressedBackdrop.current = onBackdrop(e)
        if (pressedBackdrop.current) e.preventDefault() // leave focus where it is
      }}
      onMouseUp={(e) => {
        releasedBackdrop.current = onBackdrop(e)
      }}
      onClick={(e) => {
        if (onBackdrop(e) && pressedBackdrop.current && releasedBackdrop.current) onClose()
      }}
    >
      <div className={s.panel} style={{ maxWidth: width }}>
        <div className={s.header}>
          <h2 id={titleId} className="text-heading-xl">{title}</h2>
          <button type="button" className={s.close} aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
