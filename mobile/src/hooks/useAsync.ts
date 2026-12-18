import { useCallback, useEffect, useRef, useState } from 'react';

import { getApiErrorMessage } from '../services/apiClient';

type Key = string | number | null;

interface State<T> {
  key: Key;
  data?: T;
  error?: string;
}

export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>, key: Key) {
  const [state, setState] = useState<State<T> | null>(null);
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);
  const silentRef = useRef(false);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    const silent = silentRef.current;
    silentRef.current = false;
    loadRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setState((current) => (silent && current?.key === key && current.data !== undefined ? current : { key, error: getApiErrorMessage(requestError) }));
      });
    return () => controller.abort();
  }, [key, version]);

  const reload = useCallback(() => {
    silentRef.current = true;
    setVersion((current) => current + 1);
  }, []);

  const setData = useCallback((update: (data: T | undefined) => T) => {
    setState((current) => current && { ...current, data: update(current.data) });
  }, []);

  const current = state && state.key === key ? state : null;
  return {
    data: current?.data,
    error: current?.error ?? '',
    loading: key !== null && !current,
    reload,
    setData,
  };
}
