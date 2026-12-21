import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { BackendUnavailableError } from "./lovable-api";
import { isSampleData } from "./sample-data";

export type LoadError = "offline" | "unavailable";

/**
 * Reads a screen's data when it comes into view and again on pull-to-refresh. What was last read stays on screen
 * while it is read again, so returning to a screen never flashes empty. In sample-data mode `sample` stands in for
 * the read.
 */
export function useLoad<T>(fetcher: () => Promise<T>, sample?: () => T) {
  const latest = useRef(fetcher);
  latest.current = fetcher;
  const latestSample = useRef(sample);
  latestSample.current = sample;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const made = isSampleData() ? latestSample.current : undefined;
      setData(made ? made() : await latest.current());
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
