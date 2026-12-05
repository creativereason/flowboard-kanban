import type { Priority } from '../../types'
import { cx } from './cx'
import s from './PriorityBadge.module.css'

const cls: Record<Priority, string> = { High: s.high, Medium: s.medium, Low: s.low }

export default function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={cx(s.badge, 'text-badge-2xs', cls[priority])}>{priority}</span>
}
