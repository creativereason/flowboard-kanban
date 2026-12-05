import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Board from '../components/Board'
import CardModal from '../components/CardModal'
import { ErrorBanner, Loading } from '../components/Status'
import { Button, PlusIcon } from '../components/ui'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/errors'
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
  const [cards, setCards] = useState<CardData[] | null>(null) // null until first load
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [boardError, setBoardError] = useState('')
  const [cardsError, setCardsError] = useState('')
  const [error, setError] = useState('') // failed move or delete
  const [focusSelector, setFocusSelector] = useState('') // where focus goes after a dialog changes the board

  // Runs after the dialog has closed and the board has re-rendered.
  useEffect(() => {
    if (!focusSelector) return
    document.querySelector<HTMLElement>(focusSelector)?.focus()
    setFocusSelector('')
  }, [focusSelector])

  const loadBoard = useCallback(() => {
    fetchBoard(boardId)
      .then((b) => {
        setBoard(b)
        setBoardError('')
      })
      .catch((e: Error) => setBoardError(`Couldn't load this board. ${friendlyError(e)}`))
  }, [boardId])

  const reload = useCallback(() => {
    fetchCards(boardId)
      .then((c) => {
        setCards(c)
        setCardsError('')
      })
      .catch((e: Error) => setCardsError(`Couldn't load cards. ${friendlyError(e)}`))
  }, [boardId])

  const retry = () => {
    setBoardError('')
    setCardsError('')
    loadBoard()
    reload()
  }

  useEffect(() => {
    loadBoard()
  }, [loadBoard])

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
      setError(`Couldn't save your change. ${friendlyError(e)}`)
      reload()
    }
  }

  // Errors propagate to the dialog, which stays open so nothing typed is lost.
  const saveCard = async (input: CardInput, column: ColumnId) => {
    setError('')
    if (modal.mode === 'edit') {
      const { id, column: previous } = modal.card
      const moved = column !== previous ? column : undefined
      await updateCard(id, input, moved)
      setCards((cs) => cs && cs.map((c) => (c.id === id ? { ...c, ...input, column: moved ?? c.column } : c)))
      setFocusSelector(`[data-card-id="${id}"]`)
    } else {
      const created = await createCard(boardId, input, column)
      setCards((cs) => cs && (cs.some((c) => c.id === created.id) ? cs : [...cs, created]))
      setFocusSelector(`[data-card-id="${created.id}"]`)
    }
    setModal({ mode: 'closed' })
  }

  const deleteCard = async (id: string) => {
    const column = cards?.find((c) => c.id === id)?.column
    if (column) setFocusSelector(`[data-add-card="${column}"]`)
    setCards((cs) => cs && cs.filter((c) => c.id !== id))
    setModal({ mode: 'closed' })
    await run(() => deleteCardById(id))
  }

  const moveCard = async (id: string, column: ColumnId) => {
    if (cards?.find((c) => c.id === id)?.column === column) return
    setCards((cs) => cs && cs.map((c) => (c.id === id ? { ...c, column } : c)))
    await run(() => moveCardTo(id, column))
  }

  if (board === undefined) {
    if (!boardError) return <Loading label="Loading board…" />
    return (
      <main className={s.page}>
        <ErrorBanner message={boardError} onRetry={retry} />
        <p className="text-body-base"><Link to="/">Back to My Boards</Link></p>
      </main>
    )
  }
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
        <Button icon={<PlusIcon />} disabled={!cards} onClick={() => setModal({ mode: 'create', column: 'backlog' })}>New card</Button>
      </div>
      {error && <ErrorBanner message={error} />}
      {cardsError && <ErrorBanner message={cardsError} onRetry={retry} />}
      {cards ? (
        <Board
          cards={cards}
          onMove={moveCard}
          onEdit={(card) => setModal({ mode: 'edit', card })}
          onAdd={(column) => setModal({ mode: 'create', column })}
        />
      ) : (
        !cardsError && <Loading label="Loading cards…" />
      )}
      {modal.mode !== 'closed' && (
        <CardModal
          card={modal.mode === 'edit' ? modal.card : undefined}
          initialColumn={modal.mode === 'create' ? modal.column : undefined}
          onSave={saveCard}
          onDelete={deleteCard}
          onClose={() => setModal({ mode: 'closed' })}
        />
      )}
    </>
  )
}
