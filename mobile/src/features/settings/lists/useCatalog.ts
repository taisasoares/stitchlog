import { useRef } from 'react';

import { useAsync } from '../../../hooks/useAsync';
import { getApiErrorCode, getApiErrorMessage } from '../../../services/apiClient';
import { notify } from '../../../services/notify';
import type { Catalog, CatalogItem } from './catalogs';

export function useCatalog(catalog: Catalog) {
  const { data, error, loading, setData: setItems, reload } = useAsync(catalog.list, catalog.key);
  const orderQueue = useRef(Promise.resolve());

  async function save(name: string, target: CatalogItem | null) {
    const saved = target ? await catalog.update(target.id, name) : await catalog.create(name);
    setItems((current = []) => (target ? current.map((item) => (item.id === saved.id ? saved : item)) : [...current, saved]));
    notify.success('Alteração salva.');
  }

  async function remove(id: number) {
    try {
      await catalog.remove(id);
      setItems((current = []) => current.filter((item) => item.id !== id));
      notify.success('Item excluído.');
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
      throw requestError;
    }
  }

  function reorder(next: CatalogItem[]) {
    setItems(() => next);
    orderQueue.current = orderQueue.current
      .then(() => catalog.reorder(next.map(({ id }) => id)))
      .catch(async (requestError: unknown) => {
        notify.error(
          getApiErrorCode(requestError) === 'CATALOG_ORDER_OUTDATED'
            ? 'A lista mudou em outro lugar. Mostrando a ordem mais recente.'
            : getApiErrorMessage(requestError),
        );
        try {
          const stored = await catalog.list(new AbortController().signal);
          setItems(() => stored);
        } catch {
        }
      });
  }

  return { items: data ?? [], error, loading, save, remove, reorder, reload };
}

export type CatalogState = ReturnType<typeof useCatalog>;
