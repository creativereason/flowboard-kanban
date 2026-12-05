import { useState, type FormEvent } from 'react'
import { Button, Field, ModalShell, TextInput } from './ui'
import s from './forms.module.css'

interface Props {
  onCreate: (name: string) => void
  onClose: () => void
}

export default function CreateBoardModal({ onCreate, onClose }: Props) {
  const [name, setName] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim()) onCreate(name.trim())
  }

  return (
    <ModalShell title="Create board" onClose={onClose}>
      <form className={s.form} onSubmit={submit}>
        <Field label="Board name">
          {(id) => (
            <TextInput id={id} value={name} placeholder="e.g. Product Roadmap" onChange={(e) => setName(e.target.value)} required autoFocus />
          )}
        </Field>
        <div className={s.actionsEnd}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!name.trim()}>Create</Button>
        </div>
      </form>
    </ModalShell>
  )
}
