import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { BackendUnavailableError } from "./lovable-api";

export type LoadError = "offline" | "unavailable";

/**
 * Reads a screen's data when it comes into view and again on pull-to-refresh. What was last read stays on screen
 * while it is read again, so returning to a screen never flashes empty.
 */
export function useLoad<T>(fetcher: () => Promise<T>) {
  const latest = useRef(fetcher);
  latest.current = fetcher;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await latest.current());
      setError(null);
    } catch (cause) {
      setError(cause instanceof BackendUnavailableError ? "unavailable" : "offline");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { data, setData, error, load, refreshing, refresh };
}
