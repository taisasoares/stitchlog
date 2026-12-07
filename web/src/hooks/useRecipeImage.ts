import { getRecipeImage } from '../services/recipesApi'
import { useObjectUrl } from './useObjectUrl'

export function useRecipeImage(recipeId: number | null) {
  return useObjectUrl(
    recipeId === null ? null : String(recipeId),
    (signal) => getRecipeImage(recipeId!, signal),
  )
}
