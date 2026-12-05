import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CreateBoardModal from '../components/CreateBoardModal'
import { ErrorBanner, Loading } from '../components/Status'
import { BoardTile, Button, PlusIcon } from '../components/ui'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/errors'
import { createBoard, fetchBoards } from '../lib/boards'
import type { BoardData } from '../types'
import s from './pages.module.css'

export default function BoardsPage() {
  const navigate = useNavigate()
  const [boards, setBoards] = useState<BoardData[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    fetchBoards()
      .then((b) => {
        setBoards(b)
        setError('')
      })
      .catch((e: Error) => setError(`Couldn't load boards. ${friendlyError(e)}`))
  }, [])

  useEffect(() => {
    load()
    const channel = supabase
      .channel('boards-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'boards' }, load)
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [load])

  const retry = () => {
    setError('')
    load()
  }

  const create = async (name: string) => {
    const board = await createBoard(name)
    navigate(`/boards/${board.id}`)
  }

  return (
    <main className={s.page}>
      <div className={s.pageHeader}>
        <h1 className="text-heading-xl">My Boards</h1>
        <Button variant="accent" icon={<PlusIcon />} onClick={() => setCreating(true)}>New Board</Button>
      </div>
      {error && <ErrorBanner message={error} onRetry={retry} />}
      {!boards && !error && <Loading label="Loading boards…" />}
      {boards && boards.length === 0 && <p className={`${s.empty} text-body-base`}>No boards yet. Create your first one.</p>}
      <div className={s.grid}>
        {boards?.map((b) => (
          <BoardTile key={b.id} title={b.name} createdAt={b.createdAt} onClick={() => navigate(`/boards/${b.id}`)} />
        ))}
      </div>
      {creating && <CreateBoardModal onCreate={create} onClose={() => setCreating(false)} />}
    </main>
  )
}
