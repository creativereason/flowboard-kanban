import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import Auth from './components/Auth'
import { Loading } from './components/Status'
import { Navbar } from './components/ui'
import BoardPage from './pages/BoardPage'
import BoardsPage from './pages/BoardsPage'
import { supabase } from './lib/supabase'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setAuthReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!authReady) return <Loading label="Loading…" />
  if (!session) return <Auth />

  return (
    <>
      <Navbar email={session.user.email ?? ''} onSignOut={() => supabase.auth.signOut()} />
      <Routes>
        <Route path="/" element={<BoardsPage />} />
        <Route path="/boards/:boardId" element={<BoardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
