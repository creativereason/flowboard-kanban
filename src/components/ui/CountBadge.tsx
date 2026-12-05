import s from './CountBadge.module.css'

export default function CountBadge({ count }: { count: number }) {
  return <span className={`${s.badge} text-caption-xs`}>{count}</span>
}
