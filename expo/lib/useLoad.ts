import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { answer, UnexpectedAnswerError } from "./answer";
import { ApiError, BackendUnavailableError } from "./lovable-api";
import { isSampleData } from "./sample-data";

/** "server": the website answered, but not with the data asked for. */
export type LoadError = "offline" | "unavailable" | "server";

/** Names why a read failed, for the message the screen shows. */
export function loadError(cause: unknown): LoadError {
  if (cause instanceof BackendUnavailableError) return "unavailable";
  return cause instanceof UnexpectedAnswerError || cause instanceof ApiError ? "server" : "offline";
}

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
      setData(made ? made() : answer(await latest.current()));
      setError(null);
    } catch (cause) {
      setError(loadError(cause));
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
