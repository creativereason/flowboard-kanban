import { COLUMNS, type CardData, type ColumnId } from '../types'
import { Column, KanbanCard } from './ui'
import s from './Board.module.css'

interface Props {
  cards: CardData[]
  onMove: (id: string, column: ColumnId) => void
  onEdit: (card: CardData) => void
  onAdd: (column: ColumnId) => void
}

export default function Board({ cards, onMove, onEdit, onAdd }: Props) {
  return (
    <main className={s.board}>
      {COLUMNS.map((col) => {
        const colCards = cards.filter((c) => c.column === col.id)
        return (
          <Column
            key={col.id}
            id={col.id}
            label={col.label}
            count={colCards.length}
            onDropCard={(cardId) => onMove(cardId, col.id)}
            onAddCard={() => onAdd(col.id)}
          >
            {colCards.map((card) => (
              <KanbanCard
                key={card.id}
                card={card}
                data-card-id={card.id}
                tabIndex={0}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', card.id)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onClick={() => onEdit(card)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onEdit(card)
                  }
                }}
              />
            ))}
          </Column>
        )
      })}
    </main>
  )
}
