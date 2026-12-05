import { useState, type FormEvent } from 'react'
import { PRIORITIES, type CardData, type CardInput, type Priority } from '../types'
import { Button, Field, ModalShell, Select, Textarea, TextInput } from './ui'
import s from './forms.module.css'

interface Props {
  card?: CardData
  onSave: (input: CardInput) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export default function CardModal({ card, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [assignee, setAssignee] = useState(card?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(card?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')
  const [confirming, setConfirming] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave({ title: title.trim(), description: description.trim(), assignee: assignee.trim(), priority, dueDate })
  }

  // Escape first dismisses the delete confirmation, then the modal.
  const onEscape = () => {
    if (!confirming) return false
    setConfirming(false)
    return true
  }

  return (
    <ModalShell title={card ? 'Edit card' : 'New card'} width={512} onClose={onClose} onEscape={onEscape}>
      <form className={s.form} onSubmit={submit}>
        <Field label="Name">
          {(id) => <TextInput id={id} value={title} placeholder="Enter card name..." onChange={(e) => setTitle(e.target.value)} required autoFocus />}
        </Field>
        <Field label="Description" tone="muted-uppercase">
          {(id) => <Textarea id={id} value={description} placeholder="Add a description..." onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <Field label="Assignee" tone="muted-uppercase">
          {(id) => <TextInput id={id} value={assignee} placeholder="Who's this for?" onChange={(e) => setAssignee(e.target.value)} required />}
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

        {card && confirming ? (
          <div className={`${s.actions} ${s.confirm}`} role="alert">
            <span className="text-body-sm">Delete this card? This can't be undone.</span>
            <div className={s.primaryActions}>
              <Button variant="secondary" autoFocus onClick={() => setConfirming(false)}>Cancel</Button>
              <Button variant="danger-text" onClick={() => onDelete(card.id)}>Yes, delete</Button>
            </div>
          </div>
        ) : (
          <div className={s.actions}>
            {card ? <Button variant="danger-text" onClick={() => setConfirming(true)}>Delete card</Button> : <span />}
            <div className={s.primaryActions}>
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </div>
        )}
      </form>
    </ModalShell>
  )
}
