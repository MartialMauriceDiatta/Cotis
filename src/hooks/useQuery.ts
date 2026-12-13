import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getDb } from '@/core/database/expoDb';
import type { Db } from '@/core/database/types';
import { errorMessage } from '@/core/utils/errors';

/** Charge des données SQLite à chaque fois que l'écran reprend le focus ou que les dépendances changent. */
export function useQuery<T>(loader: (db: Db) => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });
  const depsKey = JSON.stringify(deps);

  const reload = useCallback(async () => {
    try {
      const db = await getDb();
      setData(await loaderRef.current(db));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, loading, error, reload };
}
