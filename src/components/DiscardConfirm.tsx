import { Button } from './ui'
import s from './forms.module.css'

interface Props {
  onKeepEditing: () => void
  onDiscard: () => void
}

export default function DiscardConfirm({ onKeepEditing, onDiscard }: Props) {
  return (
    <div className={`${s.actions} ${s.confirm}`} role="alert">
      <span className="text-body-sm">Discard your unsaved changes?</span>
      <div className={s.primaryActions}>
        <Button variant="secondary" autoFocus onClick={onKeepEditing}>Keep editing</Button>
        <Button variant="danger-text" onClick={onDiscard}>Discard</Button>
      </div>
    </div>
  )
}
