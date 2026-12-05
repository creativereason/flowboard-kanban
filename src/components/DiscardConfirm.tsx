import { useId } from 'react'
import { Button } from './ui'
import s from './forms.module.css'

interface Props {
  onKeepEditing: () => void
  onDiscard: () => void
}

export default function DiscardConfirm({ onKeepEditing, onDiscard }: Props) {
  const questionId = useId()
  return (
    <div className={`${s.actions} ${s.confirm}`} role="group" aria-labelledby={questionId}>
      <span id={questionId} className="text-body-sm">Discard your unsaved changes?</span>
      <div className={s.primaryActions}>
        <Button variant="secondary" autoFocus aria-describedby={questionId} onClick={onKeepEditing}>Keep editing</Button>
        <Button variant="danger-text" onClick={onDiscard}>Discard</Button>
      </div>
    </div>
  )
}
