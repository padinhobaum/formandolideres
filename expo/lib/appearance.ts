import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";
import { useSyncExternalStore } from "react";

/** The appearance the person picked in the profile: follow the phone, or stay light or dark. */
export type Appearance = "system" | "light" | "dark";

const KEY = "appearance";
const listeners = new Set<() => void>();
let current: Appearance = "system";

function apply(next: Appearance) {
  current = next;
  colorScheme.set(next);
  listeners.forEach((listener) => listener());
}

/** Applies the appearance saved on this phone; call once when the app opens. */
export async function restoreAppearance(): Promise<void> {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved === "light" || saved === "dark") apply(saved);
}

/** Switches the appearance now and keeps the choice for the next time the app opens. */
export function setAppearance(next: Appearance): void {
  apply(next);
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => current,
  );
}
