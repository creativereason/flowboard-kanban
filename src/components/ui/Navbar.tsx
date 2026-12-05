import { Link, NavLink } from 'react-router-dom'
import Avatar from './Avatar'
import Button from './Button'
import LogoMark from './LogoMark'
import s from './Navbar.module.css'

interface Props {
  email: string
  onSignOut: () => void
}

/** Desktop shows brand + nav links + user actions; at <=768px the links collapse (Figma "Viewport=Mobile"). */
export default function Navbar({ email, onSignOut }: Props) {
  return (
    <header className={s.navbar}>
      <div className={s.brand}>
        <Link to="/" className={s.logoGroup}>
          <LogoMark />
          <span className="text-nav-base">FlowBoard</span>
        </Link>
        <nav className={s.nav} aria-label="Primary">
          <NavLink to="/" end className={`${s.link} text-nav-base`}>Boards</NavLink>
        </nav>
      </div>
      <div className={s.actions}>
        <Avatar name={email} size="navbar" />
        <span className={`${s.email} text-body-sm`}>{email}</span>
        <Button variant="ghost-muted" onClick={onSignOut} className={s.signOut}>Sign out</Button>
      </div>
    </header>
  )
}
