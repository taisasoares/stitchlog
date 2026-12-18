import { useCallback, useEffect, useState } from 'react';

import { getApiErrorMessage } from '../services/apiClient';
import { addFavorite, listUserFavorites, removeFavorite } from '../services/favoritesApi';
import { notify } from '../services/notify';

const NONE: ReadonlySet<number> = new Set();

export function useFavorites(userId: number | undefined) {
  const [loaded, setLoaded] = useState<{ userId: number | null; ids: ReadonlySet<number>; failed?: string }>({ userId: null, ids: NONE });
  const [pending, setPending] = useState<ReadonlySet<number>>(NONE);
  const [version, setVersion] = useState(0);
  const ids = loaded.userId === userId ? loaded.ids : NONE;
  const loading = userId !== undefined && loaded.userId !== userId;

  useEffect(() => {
    if (userId === undefined) return;
    const controller = new AbortController();
    listUserFavorites(userId, controller.signal)
      .then((favorites) => setLoaded({ userId, ids: new Set(favorites.map(({ id }) => id)) }))
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        const message = getApiErrorMessage(requestError);
        setLoaded((current) => (current.userId === userId && !current.failed ? current : { userId, ids: NONE, failed: message }));
      });
    return () => controller.abort();
  }, [userId, version]);

  const failure = loaded.failed;
  useEffect(() => {
    if (failure) notify.error(failure);
  }, [failure]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  async function toggle(recipeId: number): Promise<boolean> {
    if (userId === undefined || pending.has(recipeId)) return false;
    const wasFavorite = ids.has(recipeId);
    setPending((current) => new Set(current).add(recipeId));
    try {
      if (wasFavorite) await removeFavorite(userId, recipeId);
      else await addFavorite(userId, recipeId);
      setLoaded((current) => {
        const next = new Set(current.ids);
        if (wasFavorite) next.delete(recipeId);
        else next.add(recipeId);
        return { userId, ids: next };
      });
      notify.success(wasFavorite ? 'Receita removida dos favoritos.' : 'Receita adicionada aos favoritos.');
      return true;
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
      return false;
    } finally {
      setPending((current) => {
        const next = new Set(current);
        next.delete(recipeId);
        return next;
      });
    }
  }

  const disabled = (recipeId: number) => loading || Boolean(loaded.failed) || pending.has(recipeId);

  return { ids, loading, disabled, toggle, reload };
}
