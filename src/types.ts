export type Priority = 'High' | 'Medium' | 'Low'
export type ColumnId = 'backlog' | 'in-progress' | 'in-review' | 'done'

export interface BoardData {
  id: string
  name: string
  createdAt: string // ISO timestamp
}

export interface CardData {
  id: string
  title: string
  description: string
  assignee: string
  priority: Priority
  dueDate: string // yyyy-mm-dd
  column: ColumnId
}

export type CardInput = Omit<CardData, 'id' | 'column'>

export const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'in-review', label: 'In Review' },
  { id: 'done', label: 'Done' },
]

/** Keep in step with the check constraints in supabase/migrations. */
export const LIMITS = { boardName: 100, cardTitle: 120, cardDescription: 5000, assignee: 60 }

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
