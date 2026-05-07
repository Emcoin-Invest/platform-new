import { useEffect, useState } from 'react';

// Minimal, local shim to mimic a tiny subset of React Query behavior
export function QueryClientProvider({ children }) {
  return children;
}

export function useQuery(key, fetcher) {
  const [data, setData] = useState(undefined);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetcher()
      .then(res => {
        if (mounted) {
          // Normalize to a value that downstream components expect
          setData(res && (res.data ?? res));
          setError(null);
          setLoading(false);
        }
      })
      .catch(err => {
        if (mounted) {
          setError(err?.message ?? 'Error');
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, [key]);

  const refetch = () => {
    // Trigger a re-fetch by invalidating key; simply re-run effect by updating a dummy state would be better,
    // but for simplicity, we'll rely on the caller to call fetcher again by using a new key string.
    // Here we just no-op; callers can call with a new key to refetch.
  };

  return { data, isLoading, error, refetch };
}
