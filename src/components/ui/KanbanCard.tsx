import type { HTMLAttributes } from 'react'
import type { CardData } from '../../types'
import Avatar from './Avatar'
import PriorityBadge from './PriorityBadge'
import { cx } from './cx'
import s from './KanbanCard.module.css'

export function formatShortDate(iso: string): string {
  if (!iso) return 'No due date'
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

interface Props extends HTMLAttributes<HTMLElement> {
  card: Pick<CardData, 'title' | 'priority' | 'dueDate' | 'assignee'>
  dragging?: boolean
}

export default function KanbanCard({ card, dragging, className, ...rest }: Props) {
  return (
    <article className={cx(s.card, dragging && s.dragging, className)} {...rest}>
      <p className={cx(s.title, 'text-card-title')}>{card.title}</p>
      <div className={s.meta}>
        <PriorityBadge priority={card.priority} />
        <span className="text-caption-xs">{formatShortDate(card.dueDate)}</span>
      </div>
      <div className={s.assignee}>
        <Avatar name={card.assignee} size="card" />
        <span className="text-caption-xs">{card.assignee}</span>
      </div>
    </article>
  )
}
