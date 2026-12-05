import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Board from '../components/Board'
import CardModal from '../components/CardModal'
import { Button, PlusIcon } from '../components/ui'
import { supabase } from '../lib/supabase'
import { fetchBoard } from '../lib/boards'
import { createCard, deleteCardById, fetchCards, moveCardTo, updateCard } from '../lib/cards'
import type { BoardData, CardData, CardInput, ColumnId } from '../types'
import s from './pages.module.css'

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create'; column: ColumnId }
  | { mode: 'edit'; card: CardData }

export default function BoardPage() {
  const { boardId = '' } = useParams()
  const [board, setBoard] = useState<BoardData | null | undefined>(undefined)
  const [cards, setCards] = useState<CardData[]>([])
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [error, setError] = useState('')

  const reload = useCallback(() => {
    fetchCards(boardId)
      .then(setCards)
      .catch((e: Error) => setError(e.message))
  }, [boardId])

  useEffect(() => {
    fetchBoard(boardId)
      .then(setBoard)
      .catch((e: Error) => {
        setError(e.message)
        setBoard(null)
      })
  }, [boardId])

  // Initial load + live updates from teammates.
  useEffect(() => {
    reload()
    const channel = supabase
      .channel(`cards-${boardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards', filter: `board_id=eq.${boardId}` }, reload)
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [boardId, reload])

  // Run a write; on failure show the error and resync with the server.
  const run = async (op: () => Promise<unknown>) => {
    setError('')
    try {
      await op()
    } catch (e) {
      setError((e as Error).message)
      reload()
    }
  }

  const saveCard = async (input: CardInput) => {
    const current = modal
    setModal({ mode: 'closed' })
    if (current.mode === 'edit') {
      const id = current.card.id
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...input } : c)))
      await run(() => updateCard(id, input))
    } else if (current.mode === 'create') {
      await run(async () => {
        const created = await createCard(boardId, input, current.column)
        setCards((cs) => (cs.some((c) => c.id === created.id) ? cs : [...cs, created]))
      })
    }
  }

  const deleteCard = async (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id))
    setModal({ mode: 'closed' })
    await run(() => deleteCardById(id))
  }

  const moveCard = async (id: string, column: ColumnId) => {
    if (cards.find((c) => c.id === id)?.column === column) return
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, column } : c)))
    await run(() => moveCardTo(id, column))
  }

  if (board === undefined) return null
  if (board === null) {
    return (
      <main className={s.page}>
        <p className="text-body-base">Board not found. <Link to="/">Back to My Boards</Link></p>
      </main>
    )
  }

  return (
    <>
      <div className={s.subBar}>
        <nav className={`${s.breadcrumb} text-body-sm`} aria-label="Breadcrumb">
          <Link to="/">Boards</Link>
          <span aria-hidden="true">/</span>
          <span className={s.current}>{board.name}</span>
        </nav>
        <Button icon={<PlusIcon />} onClick={() => setModal({ mode: 'create', column: 'backlog' })}>New card</Button>
      </div>
      {error && <div className={s.banner} role="alert">{error}</div>}
      <Board
        cards={cards}
        onMove={moveCard}
        onEdit={(card) => setModal({ mode: 'edit', card })}
        onAdd={(column) => setModal({ mode: 'create', column })}
      />
      {modal.mode !== 'closed' && (
        <CardModal
          card={modal.mode === 'edit' ? modal.card : undefined}
          onSave={saveCard}
          onDelete={deleteCard}
          onClose={() => setModal({ mode: 'closed' })}
        />
      )}
    </>
  )
}
