import { supabase } from './supabase'
import type { CardData, CardInput, ColumnId, Priority } from '../types'

interface Row {
  id: string
  title: string
  description: string
  assignee: string
  priority: Priority
  due_date: string
  column_id: ColumnId
}

const COLS = 'id,title,description,assignee,priority,due_date,column_id'

const toCard = (r: Row): CardData => ({
  id: r.id,
  title: r.title,
  description: r.description ?? '',
  assignee: r.assignee,
  priority: r.priority,
  dueDate: r.due_date,
  column: r.column_id,
})

const toRow = (i: CardInput) => ({
  title: i.title,
  description: i.description,
  assignee: i.assignee,
  priority: i.priority,
  due_date: i.dueDate,
})

export async function fetchCards(boardId: string): Promise<CardData[]> {
  const { data, error } = await supabase
    .from('cards')
    .select(COLS)
    .eq('board_id', boardId)
    .order('created_at')
  if (error) throw error
  return (data as Row[]).map(toCard)
}

export async function createCard(boardId: string, input: CardInput, column: ColumnId = 'backlog'): Promise<CardData> {
  const { data, error } = await supabase
    .from('cards')
    .insert({ ...toRow(input), board_id: boardId, column_id: column })
    .select(COLS)
    .single()
  if (error) throw error
  return toCard(data as Row)
}

/** Pass `column` only when it changed, so an edit doesn't undo a teammate's move. */
export async function updateCard(id: string, input: CardInput, column?: ColumnId): Promise<void> {
  const row = column ? { ...toRow(input), column_id: column } : toRow(input)
  const { error } = await supabase.from('cards').update(row).eq('id', id)
  if (error) throw error
}

export async function moveCardTo(id: string, column: ColumnId): Promise<void> {
  const { error } = await supabase.from('cards').update({ column_id: column }).eq('id', id)
  if (error) throw error
}

export async function deleteCardById(id: string): Promise<void> {
  const { error } = await supabase.from('cards').delete().eq('id', id)
  if (error) throw error
}
