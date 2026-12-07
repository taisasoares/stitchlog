import { useRef } from 'react'
import { toast } from 'react-toastify'
import { useAsync } from '../../../hooks/useAsync'
import { getApiErrorMessage } from '../../../services/apiClient'
import type { Catalog, CatalogItem } from './catalogs'

export function useCatalog(catalog: Catalog) {
  const { data, error, loading, setData: setItems } = useAsync(catalog.list, catalog.key)
  const orderQueue = useRef(Promise.resolve())

  async function save(name: string, target: CatalogItem | null) {
    const saved = target ? await catalog.update(target.id, name) : await catalog.create(name)
    setItems((current = []) => target
      ? current.map((item) => item.id === saved.id ? saved : item)
      : [...current, saved])
    toast.success('Alteração salva.')
  }

  async function remove(id: number) {
    try {
      await catalog.remove(id)
      setItems((current = []) => current.filter((item) => item.id !== id))
      toast.success('Item excluído.')
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
      throw requestError
    }
  }

  function reorder(next: CatalogItem[]) {
    setItems(() => next)
    orderQueue.current = orderQueue.current
      .then(() => catalog.reorder(next.map(({ id }) => id)))
      .catch(async (requestError: unknown) => {
        toast.error(getApiErrorMessage(requestError))
        try {
          const stored = await catalog.list(new AbortController().signal)
          setItems(() => stored)
        } catch {
        }
      })
  }

  return { items: data ?? [], error, loading, save, remove, reorder }
}

export type CatalogState = ReturnType<typeof useCatalog>
