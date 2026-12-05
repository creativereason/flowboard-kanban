import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronDownIcon } from './icons'
import { cx } from './cx'
import s from './Field.module.css'

/** Label atom — default (Label/sm) or muted uppercase (Label/xs Uppercase). */
export function Label({
  htmlFor,
  tone = 'default',
  children,
}: {
  htmlFor?: string
  tone?: 'default' | 'muted-uppercase'
  children: ReactNode
}) {
  return (
    <label htmlFor={htmlFor} className={cx(s.label, tone === 'muted-uppercase' ? 'text-label-xs-upper' : 'text-label-sm', tone === 'muted-uppercase' && s.muted)}>
      {children}
    </label>
  )
}

interface FieldProps {
  label: string
  tone?: 'default' | 'muted-uppercase'
  children: (id: string) => ReactNode
}

/** Label + control wrapper (8px gap). Generates the id that ties them together. */
export function Field({ label, tone, children }: FieldProps) {
  const id = useId()
  return (
    <div className={s.field}>
      <Label htmlFor={id} tone={tone}>{label}</Label>
      {children(id)}
    </div>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(s.control, className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(s.control, s.textarea, className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={s.selectWrap}>
      <select className={cx(s.control, s.select, className)} {...rest}>
        {children}
      </select>
      <ChevronDownIcon className={s.chevron} />
    </span>
  )
}
