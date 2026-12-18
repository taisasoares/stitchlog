import type { Tag } from '@web/types/tag';

import { useAsync } from '../../../hooks/useAsync';
import { getApiErrorMessage } from '../../../services/apiClient';
import { notify } from '../../../services/notify';
import { getRecipe } from '../../../services/recipesApi';
import { listRecipeTags } from '../../../services/tagsApi';

export function useRecipeDetails(recipeId: number | null) {
  const { data, error, loading, reload } = useAsync(
    (signal) =>
      Promise.all([
        getRecipe(recipeId!, signal),
        listRecipeTags(recipeId!, signal).catch((requestError: unknown) => {
          if (!signal.aborted) notify.error(`Não foi possível carregar as tags. ${getApiErrorMessage(requestError)}`);
          return [] as Tag[];
        }),
      ]),
    recipeId,
  );
  return { recipe: data?.[0], tags: data?.[1] ?? [], error, loading, reload };
}
