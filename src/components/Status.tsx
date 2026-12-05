import { Button } from './ui'
import s from '../pages/pages.module.css'

export function Loading({ label }: { label: string }) {
  return <p className={`${s.loading} text-body-base`} role="status">{label}</p>
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className={s.banner} role="alert">
      <span>{message}</span>
      {onRetry && <Button variant="danger-text" onClick={onRetry}>Retry</Button>}
    </div>
  )
}
