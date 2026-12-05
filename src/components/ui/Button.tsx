import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'
import s from './Button.module.css'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'danger-text' | 'ghost-muted'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** Optional leading icon */
  icon?: ReactNode
  fullWidth?: boolean
}

const variantClass: Record<ButtonVariant, string> = {
  primary: s.primary,
  accent: s.accent,
  secondary: s.secondary,
  'danger-text': s.dangerText,
  'ghost-muted': s.ghostMuted,
}

export default function Button({
  variant = 'primary',
  icon,
  fullWidth,
  className,
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button type={type} className={cx(s.button, variantClass[variant], fullWidth && s.full, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}
