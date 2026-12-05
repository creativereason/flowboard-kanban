import { useState, type FormEvent } from 'react'
import { Button, Field, ModalShell, TextInput } from './ui'
import { friendlyError } from '../lib/errors'
import { LIMITS } from '../types'
import DiscardConfirm from './DiscardConfirm'
import { useDiscardGuard } from './useDiscardGuard'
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

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving || !name.trim()) return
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
              <TextInput id={id} value={name} maxLength={LIMITS.boardName} placeholder="e.g. Product Roadmap" onChange={(e) => setName(e.target.value)} required autoFocus />
            )}
          </Field>
        </fieldset>
        {error && <p className={s.error} role="alert">{error}</p>}
        {discarding ? (
          <DiscardConfirm onKeepEditing={keepEditing} onDiscard={onClose} />
        ) : (
          <div className={s.actionsEnd}>
            <Button variant="secondary" disabled={saving} onClick={requestClose}>Cancel</Button>
            <Button type="submit" disabled={saving || !name.trim()}>{saving ? 'Creating…' : 'Create'}</Button>
          </div>
        )}
      </form>
    </ModalShell>
  )
}
