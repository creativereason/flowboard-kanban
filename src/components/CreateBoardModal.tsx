import { useState, type FormEvent } from 'react'
import { Button, Field, ModalShell, TextInput } from './ui'
import { friendlyError } from '../lib/errors'
import { LIMITS } from '../types'
import DiscardConfirm from './DiscardConfirm'
import { useDiscardGuard } from './useDiscardGuard'
import { useReturnFocus } from './useReturnFocus'
import s from './forms.module.css'

interface Props {
  /** Rejects if creation fails; the parent leaves the page on success */
  onCreate: (name: string) => Promise<void>
  onClose: () => void
}

export default function CreateBoardModal({ onCreate, onClose }: Props) {
  const [name, setName] = useState('')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { discarding, requestClose, keepEditing } = useDiscardGuard(name.trim() !== '', saving, onClose)
  const rememberFocus = useReturnFocus(saving) // a failed save returns focus to the form

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving || !name.trim()) return
    const focused = document.activeElement as HTMLElement | null
    rememberFocus(e.currentTarget.contains(focused) ? focused : (e.nativeEvent as SubmitEvent).submitter)
    keepEditing()
    setSaving(true)
    setError('')
    try {
      await onCreate(name.trim())
    } catch (err) {
      setError(`Couldn't create the board. ${friendlyError(err)}`)
      setSaving(false)
    }
  }

  const onEscape = () => {
    if (!discarding) return false
    keepEditing()
    return true
  }

  return (
    <ModalShell title="Create board" onClose={requestClose} onEscape={onEscape}>
      <form className={s.form} onSubmit={submit}>
        <fieldset className={s.fields} disabled={saving}>
          <Field label="Board name">
            {(id) => (
              <TextInput id={id} value={name} maxLength={LIMITS.boardName} placeholder="e.g. Product Roadmap" onChange={(e) => setName(e.target.value)} required data-autofocus />
            )}
          </Field>
        </fieldset>
        {error && <p className={s.error} role="alert">{error}</p>}
        {discarding && <DiscardConfirm onKeepEditing={keepEditing} onDiscard={onClose} />}
        <div className={s.actionsEnd} hidden={discarding}>
          <Button variant="secondary" disabled={saving} onClick={requestClose}>Cancel</Button>
          <Button type="submit" disabled={saving || discarding || !name.trim()}>{saving ? 'Creating…' : 'Create'}</Button>
        </div>
      </form>
    </ModalShell>
  )
}
