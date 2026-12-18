import { useCallback, useEffect, useRef, useState } from 'react';
import type { Page, PageRequest } from '@web/types/page';

import { getApiErrorMessage } from '../services/apiClient';

export const PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 100;
const TYPING_DELAY_MS = 300;

type Load<P> = (page: PageRequest, signal: AbortSignal) => Promise<P>;

interface Loaded<P> {
  query: string;
  page: P;
}

export function useInfiniteList<P extends Page<{ id: number }>>(query: string, load: Load<P>, { typing = false } = {}) {
  const [loaded, setLoaded] = useState<Loaded<P> | null>(null);
  const [failure, setFailure] = useState<{ query: string; message: string } | null>(null);
  const [moreFor, setMoreFor] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const loadRef = useRef(load);
  const typingRef = useRef(typing);
  const controllerRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  const loadedRef = useRef<Loaded<P> | null>(null);
  const silentRef = useRef(false);

  useEffect(() => {
    loadRef.current = load;
    typingRef.current = typing;
    loadedRef.current = loaded;
  });

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    busyRef.current = false;
    const silent = silentRef.current;
    silentRef.current = false;

    async function first() {
      const known = loadedRef.current?.query === query ? loadedRef.current.page.items.length : 0;
      const wanted = silent ? Math.max(known, PAGE_SIZE) : PAGE_SIZE;
      let page = await loadRef.current({ limit: Math.min(wanted, MAX_PAGE_SIZE), offset: 0 }, controller.signal);
      while (page.items.length < Math.min(wanted, page.total)) {
        const offset = page.items.length;
        const next = await loadRef.current({ limit: Math.min(wanted - offset, MAX_PAGE_SIZE), offset }, controller.signal);
        if (next.items.length === 0) break;
        page = { ...next, items: [...page.items, ...next.items] };
      }
      if (controller.signal.aborted) return;
      setFailure(null);
      setLoaded({ query, page });
    }

    const timer = setTimeout(
      () => {
        first()
          .catch((requestError: unknown) => {
            if (controller.signal.aborted) return;
            if (silent && loadedRef.current?.query === query) return;
            setFailure({ query, message: getApiErrorMessage(requestError) });
          })
          .finally(() => {
            if (!controller.signal.aborted) setRefreshing(false);
          });
      },
      typingRef.current && !silent ? TYPING_DELAY_MS : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, version]);

  const current = loaded?.query === query ? loaded.page : null;
  const items: P['items'] = current?.items ?? [];

  const loadMore = useCallback(async () => {
    const signal = controllerRef.current?.signal;
    if (!current || !signal || busyRef.current || current.items.length >= current.total) return;
    busyRef.current = true;
    setMoreFor(query);
    setFailure(null);
    try {
      const next = await loadRef.current({ limit: PAGE_SIZE, offset: current.items.length }, signal);
      if (signal.aborted) return;
      setLoaded((state) => {
        if (state?.query !== query) return state;
        const knownIds = new Set(state.page.items.map(({ id }) => id));
        const added = next.items.filter(({ id }) => !knownIds.has(id));
        const all = [...state.page.items, ...added];
        return { query, page: { ...next, items: all, total: added.length ? next.total : all.length } };
      });
    } catch (requestError) {
      if (!signal.aborted) setFailure({ query, message: getApiErrorMessage(requestError) });
    } finally {
      if (!signal.aborted) busyRef.current = false;
      setMoreFor((waiting) => (waiting === query ? null : waiting));
    }
  }, [current, query]);

  const remove = useCallback((id: number) => {
    setLoaded((state) => {
      if (!state || !state.page.items.some((item) => item.id === id)) return state;
      const rest = state.page.items.filter((item) => item.id !== id);
      return { ...state, page: { ...state.page, items: rest, total: state.page.total - 1 } };
    });
  }, []);

  const reload = useCallback(() => {
    silentRef.current = true;
    setVersion((value) => value + 1);
  }, []);

  const refresh = useCallback(() => {
    silentRef.current = true;
    setRefreshing(true);
    setVersion((value) => value + 1);
  }, []);

  const error = failure?.query === query ? failure.message : '';

  return {
    items,
    total: current?.total ?? 0,
    latest: loaded?.page,
    loading: !current && !error,
    error: current ? '' : error,
    hasMore: Boolean(current && items.length < current.total),
    loadingMore: moreFor === query,
    moreError: current ? error : '',
    refreshing,
    loadMore,
    remove,
    reload,
    refresh,
  };
}
