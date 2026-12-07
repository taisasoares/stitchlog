import type { Page } from './page'

export type ExecutionStatus = 'in_progress' | 'completed'

export interface Execution {
  id: number
  recipe_id: number
  recipe_title: string
  status: ExecutionStatus
  progress: number | null
  started_at: string
  updated_at: string
  completed_at: string | null
  version_id: number
  revision: number
}

export interface ExecutionFilters {
  status?: 'in_progress' | 'completed'
  search?: string
  recipeId?: number
}

export interface ExecutionPage extends Page<Execution> {
  counts: { in_progress: number; completed: number }
}
