import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Button, Field, LogoMark, TextInput } from './ui'
import { cx } from './ui/cx'
import s from './Auth.module.css'
import f from './forms.module.css'

type Mode = 'signin' | 'signup'

export default function Auth() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session) setNotice('Check your email to confirm your account, then sign in.')
    }
    setBusy(false)
  }

  return (
    <main className={s.page}>
      <div className={s.brand}>
        <LogoMark size={48} />
        <h1 className="text-heading-2xl">FlowBoard</h1>
        <p className={cx(s.sub, 'text-body-sm')}>Sign in to manage your boards</p>
      </div>
      <form className={s.card} onSubmit={submit}>
        <div className={s.tabs} role="tablist" aria-label="Sign in or sign up">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={cx(s.tab, mode === m && s.active, 'text-label-sm')}
              onClick={() => setMode(m)}
            >
              {m === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>
        <Field label="Email">
          {(id) => <TextInput id={id} type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />}
        </Field>
        <Field label="Password">
          {(id) => <TextInput id={id} type="password" value={password} minLength={mode === 'signup' ? 8 : undefined} onChange={(e) => setPassword(e.target.value)} required />}
        </Field>
        {error && <p className={f.error} role="alert">{error}</p>}
        {notice && <p className={f.notice}>{notice}</p>}
        <Button type="submit" fullWidth disabled={busy}>{mode === 'signin' ? 'Sign in' : 'Create account'}</Button>
      </form>
    </main>
  )
}
