import { toast } from 'react-toastify'
import { useAsync } from '../../../hooks/useAsync'
import { getApiErrorMessage } from '../../../services/apiClient'
import { getRecipe } from '../../../services/recipesApi'
import { listRecipeTags } from '../../../services/tagsApi'
import type { Tag } from '../../../types/tag'

export function useRecipeDetails(recipeId: number | null) {
  const { data, error, loading } = useAsync(
    (signal) => Promise.all([
      getRecipe(recipeId!, signal),
      listRecipeTags(recipeId!, signal).catch((requestError: unknown) => {
        if (!signal.aborted) toast.error(`Não foi possível carregar as tags. ${getApiErrorMessage(requestError)}`)
        return [] as Tag[]
      }),
    ]),
    recipeId,
  )
  return { recipe: data?.[0], tags: data?.[1] ?? [], error, loading }
}
