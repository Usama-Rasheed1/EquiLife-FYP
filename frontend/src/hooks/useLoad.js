import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data for a screen: { data, error, loading, reload, setData }.
 * Runs again when `key` changes, and ignores answers that arrive too late.
 */
export default function useLoad(loader, key = '') {
  const [state, setState] = useState({ key, data: undefined, error: null, loading: true });
  const loaderRef = useRef(loader);
  const latest = useRef(0);
  useEffect(() => { loaderRef.current = loader; });

  const reload = useCallback(async () => {
    const run = ++latest.current;
    setState((s) => ({ ...s, key, data: s.key === key ? s.data : undefined, error: null, loading: true }));
    try {
      const data = await loaderRef.current();
      if (run === latest.current) setState({ key, data, error: null, loading: false });
    } catch (error) {
      if (run === latest.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, [key]);

  useEffect(() => {
    reload();
    return () => { latest.current += 1; };
  }, [reload]);

  const setData = useCallback((change) => setState((s) => ({ ...s, data: typeof change === 'function' ? change(s.data) : change })), []);
  // While the key has just changed, the old data must not be shown under the new one
  const current = state.key === key ? state : { data: undefined, error: null, loading: true };
  return { data: current.data, error: current.error, loading: current.loading, reload, setData };
}
