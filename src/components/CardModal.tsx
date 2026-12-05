import { useState, type FormEvent } from 'react'
import { COLUMNS, LIMITS, PRIORITIES, type CardData, type CardInput, type ColumnId, type Priority } from '../types'
import { Button, Field, ModalShell, Select, Textarea, TextInput } from './ui'
import { friendlyError } from '../lib/errors'
import DiscardConfirm from './DiscardConfirm'
import { useDiscardGuard } from './useDiscardGuard'
import s from './forms.module.css'

interface Props {
  card?: CardData
  /** Starting status for a new card */
  initialColumn?: ColumnId
  /** Rejects if the save fails; the parent closes the dialog on success */
  onSave: (input: CardInput, column: ColumnId) => Promise<void>
  onDelete: (id: string) => void
  onClose: () => void
}

export default function CardModal({ card, initialColumn = 'backlog', onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [assignee, setAssignee] = useState(card?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(card?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')
  const [column, setColumn] = useState<ColumnId>(card?.column ?? initialColumn)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const dirty =
    title !== (card?.title ?? '') ||
    description !== (card?.description ?? '') ||
    assignee !== (card?.assignee ?? '') ||
    priority !== (card?.priority ?? 'Medium') ||
    dueDate !== (card?.dueDate ?? '') ||
    column !== (card?.column ?? initialColumn)
  const { discarding, requestClose, keepEditing } = useDiscardGuard(dirty, saving, onClose)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    keepEditing()
    setConfirming(false)
    setSaving(true)
    setError('')
    try {
      await onSave(
        { title: title.trim(), description: description.trim(), assignee: assignee.trim(), priority, dueDate },
        column,
      )
    } catch (err) {
      setError(`Couldn't save. ${friendlyError(err)}`)
      setSaving(false)
    }
  }

  // Escape first dismisses an open confirmation, then requests close.
  const onEscape = () => {
    if (discarding) keepEditing()
    else if (confirming) setConfirming(false)
    else return false
    return true
  }

  return (
    <ModalShell title={card ? 'Edit card' : 'New card'} width={512} onClose={requestClose} onEscape={onEscape}>
      <form className={s.form} onSubmit={submit}>
        <fieldset className={s.fields} disabled={saving}>
        <Field label="Name">
          {(id) => <TextInput id={id} value={title} maxLength={LIMITS.cardTitle} placeholder="Enter card name..." onChange={(e) => setTitle(e.target.value)} required autoFocus />}
        </Field>
        <Field label="Description" tone="muted-uppercase">
          {(id) => <Textarea id={id} value={description} maxLength={LIMITS.cardDescription} placeholder="Add a description..." onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <Field label="Assignee" tone="muted-uppercase">
          {(id) => <TextInput id={id} value={assignee} maxLength={LIMITS.assignee} placeholder="Who's this for?" onChange={(e) => setAssignee(e.target.value)} required />}
        </Field>
        <Field label="Status" tone="muted-uppercase">
          {(id) => (
            <Select id={id} value={column} onChange={(e) => setColumn(e.target.value as ColumnId)}>
              {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </Select>
          )}
        </Field>
        <div className={s.row}>
          <Field label="Priority" tone="muted-uppercase">
            {(id) => (
              <Select id={id} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Due Date" tone="muted-uppercase">
            {(id) => <TextInput id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />}
          </Field>
        </div>

        </fieldset>
        {error && <p className={s.error} role="alert">{error}</p>}

        {discarding ? (
          <DiscardConfirm onKeepEditing={keepEditing} onDiscard={onClose} />
        ) : card && confirming ? (
          <div className={`${s.actions} ${s.confirm}`} role="alert">
            <span className="text-body-sm">Delete this card? This can't be undone.</span>
            <div className={s.primaryActions}>
              <Button variant="secondary" autoFocus onClick={() => setConfirming(false)}>Cancel</Button>
              <Button variant="danger-text" onClick={() => onDelete(card.id)}>Yes, delete</Button>
            </div>
          </div>
        ) : (
          <div className={s.actions}>
            {card ? <Button variant="danger-text" disabled={saving} onClick={() => setConfirming(true)}>Delete card</Button> : <span />}
            <div className={s.primaryActions}>
              <Button variant="secondary" disabled={saving} onClick={requestClose}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </div>
        )}
      </form>
    </ModalShell>
  )
}
