import { supabase } from './supabase'
import type { BoardData } from '../types'

interface Row {
  id: string
  name: string
  created_at: string
}

const COLS = 'id,name,created_at'
const toBoard = (r: Row): BoardData => ({ id: r.id, name: r.name, createdAt: r.created_at })

export async function fetchBoards(): Promise<BoardData[]> {
  const { data, error } = await supabase.from('boards').select(COLS).order('created_at')
  if (error) throw error
  return (data as Row[]).map(toBoard)
}

export async function fetchBoard(id: string): Promise<BoardData | null> {
  const { data, error } = await supabase.from('boards').select(COLS).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toBoard(data as Row) : null
}

export async function createBoard(name: string): Promise<BoardData> {
  const { data, error } = await supabase.from('boards').insert({ name }).select(COLS).single()
  if (error) throw error
  return toBoard(data as Row)
}
