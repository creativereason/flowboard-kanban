import { cx } from './cx'
import s from './Avatar.module.css'

interface Props {
  /** Name or email; first letter is shown */
  name: string
  size?: 'navbar' | 'card'
}

export default function Avatar({ name, size = 'card' }: Props) {
  const initial = (name.trim()[0] ?? '?').toUpperCase()
  return (
    <span className={cx(s.avatar, size === 'navbar' ? s.navbar : s.card)} aria-hidden="true">
      {initial}
    </span>
  )
}
