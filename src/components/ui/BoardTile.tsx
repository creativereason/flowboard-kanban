import type { ButtonHTMLAttributes } from 'react'
import s from './BoardTile.module.css'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  title: string
  createdAt: string // ISO timestamp
}

export default function BoardTile({ title, createdAt, className, ...rest }: Props) {
  const date = new Date(createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <button type="button" className={`${s.tile} ${className ?? ''}`} {...rest}>
      <span className="text-title-board-tile">{title}</span>
      <span className={`${s.date} text-body-sm`}>Created {date}</span>
    </button>
  )
}
