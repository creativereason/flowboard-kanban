import { useState, type ReactNode } from 'react'
import CountBadge from './CountBadge'
import Button from './Button'
import { PlusIcon, UploadIcon } from './icons'
import { cx } from './cx'
import s from './Column.module.css'

interface Props {
  id: string
  label: string
  count: number
  children?: ReactNode
  onDropCard: (cardId: string) => void
  onAddCard?: () => void
}

export default function Column({ id, label, count, children, onDropCard, onAddCard }: Props) {
  const [over, setOver] = useState(false)

  return (
    <section
      className={cx(s.column, over && s.over)}
      data-testid={`column-${id}`}
      aria-label={label}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const cardId = e.dataTransfer.getData('text/plain')
        if (cardId) onDropCard(cardId)
      }}
    >
      <header className={s.header}>
        <h2 className="text-column-name">{label}</h2>
        <CountBadge count={count} />
      </header>
      {count === 0 ? (
        <div className={s.empty}>
          <UploadIcon />
          <span className="text-caption-xs">Drop cards here</span>
        </div>
      ) : (
        <div className={s.list}>{children}</div>
      )}
      {onAddCard && (
        <Button variant="ghost-muted" icon={<PlusIcon />} onClick={onAddCard} className={s.add} data-add-card={id}>
          Add card
        </Button>
      )}
    </section>
  )
}
