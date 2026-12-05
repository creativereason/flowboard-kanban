import { LogoIcon } from './icons'
import { cx } from './cx'
import s from './LogoMark.module.css'

interface Props {
  /** 32 = navbar, 48 = login */
  size?: 32 | 48
}

export default function LogoMark({ size = 32 }: Props) {
  return (
    <span className={cx(s.mark, size === 48 && s.large)}>
      <LogoIcon size={size === 48 ? 24 : 20} />
    </span>
  )
}
