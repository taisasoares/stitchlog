import type { RecipeDifficulty, RecipeSort } from '@shared/recipes/recipes.constants'
import type { RecipeContent } from '../domain/recipeContent'

export * from '@shared/recipes/recipes.constants'

export interface Recipe {
  id: number
  title: string
  description: string | null
  difficulty: RecipeDifficulty
  category_id: number | null
  category: string | null
  created_at: string
}

export interface RecipeInput {
  title: string
  description: string | null
  difficulty: RecipeDifficulty
  categoryId: number | null
}

export interface RecipeSaveInput extends RecipeInput {
  tagIds: number[]
  materials: Array<{ materialId: number; quantity: number | null; notes: string | null }>
  content?: RecipeContent & { baseVersionId?: number | null }
}

export interface TrashedRecipe extends Recipe {
  deleted_at: string
}

export interface RecipeFilters {
  search?: string
  categoryId?: number
  difficulty?: RecipeDifficulty
  tagId?: number
  sort?: RecipeSort
  favorites?: boolean
}
