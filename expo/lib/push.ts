// Notifications of the Formando Líderes app: the kinds it sends, this phone's registration with the server,
// and the weekly Clima de Turma reminder, which the phone schedules by itself.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

import { registerPushDevice, unregisterPushDevice } from "@/lib/api.gen";
import { defineNotifications } from "@/lib/os/notifications";

const native = Platform.OS === "ios" || Platform.OS === "android";
const TOKEN_KEY = "fl.push.token";
const CLIMATE_ID = "fl-climate-weekly";

/** The kinds match the server's; on Android each one is a channel the person can mute by itself. */
export const appNotifications = defineNotifications({
  notice: { label: "Avisos" },
  article: { label: "Artigos" },
  video: { label: "Videoaulas" },
  live: { label: "Transmissões ao vivo" },
  forum: { label: "Fórum" },
  climate: { label: "Clima de Turma" },
  manual: { label: "Comunicados da coordenação" },
});

export type PushKind = "notice" | "article" | "video" | "live" | "forum" | "climate" | "manual";
export const PUSH_KINDS: PushKind[] = ["notice", "article", "video", "live", "forum", "climate", "manual"];

// Screens a notification written by the coordination may open; anything else opens the home screen.
const MANUAL_PATHS = new Set(["/mural", "/clima", "/ao-vivo", "/videoaulas", "/forum", "/materiais", "/resultados"]);

/** The screen a tapped notification opens. */
export function routeFor(kind: PushKind, id: string, data: Record<string, unknown>): string {
  const item = /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  switch (kind) {
    case "notice":
    case "article":
      return item ? `/aviso/${item}` : "/mural";
    case "video":
      return item ? `/aula/${item}` : "/videoaulas";
    case "forum":
      return item ? `/topico/${item}` : "/forum";
    case "live":
      return "/ao-vivo";
    case "climate":
      return "/clima";
    case "manual": {
      const path = typeof data["path"] === "string" ? data["path"] : "";
      return MANUAL_PATHS.has(path) ? path : "/";
    }
  }
}

// MARK: - This phone's registration

/** "unavailable": notifications are allowed, but this build of the app cannot receive them from the server. */
export type PushStatus = "idle" | "registered" | "unavailable";
let status: PushStatus = "idle";
let registeredFor: string | null = null;
const listeners = new Set<() => void>();
function setStatus(next: PushStatus) {
  if (next === status) return;
  status = next;
  listeners.forEach((l) => l());
}
export function usePushStatus(): PushStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

/** Tells the server which phone belongs to the signed-in account. Call once notifications are allowed. */
export async function syncPushDevice(userId: string): Promise<void> {
  if (!native) return;
  let token = "";
  try {
    const device = await Notifications.getDevicePushTokenAsync();
    token = typeof device.data === "string" ? device.data : "";
  } catch {
    // A build made before notifications were added has no way to get an address.
  }
  if (!token) {
    setStatus("unavailable");
    return;
  }
  const key = `${userId}:${token}`;
  if (registeredFor === key) return;
  try {
    await registerPushDevice({ token, platform: Platform.OS === "ios" ? "ios" : "android" });
    registeredFor = key;
    await AsyncStorage.setItem(TOKEN_KEY, token);
    setStatus("registered");
  } catch {
    // Tried again the next time the app opens; local reminders keep working meanwhile.
  }
}

/** Before signing out: this phone stops receiving the account's notifications. Never blocks the sign-out. */
export async function forgetPushDevice(): Promise<void> {
  if (!native) return;
  registeredFor = null;
  setStatus("idle");
  await syncClimateReminder(false);
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) return;
    await AsyncStorage.removeItem(TOKEN_KEY);
    await unregisterPushDevice({ token });
  } catch {
    // The server also drops an address Apple or Google reports as gone.
  }
}

// MARK: - Weekly Clima de Turma reminder

/** Every Monday at 08:00 on this phone, when a new week of the Clima de Turma opens. Needs no server. */
export async function syncClimateReminder(enabled: boolean): Promise<void> {
  if (!native) return;
  try {
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    const exists = pending.some((request) => request.identifier === CLIMATE_ID);
    if (!enabled) {
      if (exists) await Notifications.cancelScheduledNotificationAsync(CLIMATE_ID);
      return;
    }
    if (exists) return;
    await Notifications.scheduleNotificationAsync({
      identifier: CLIMATE_ID,
      content: {
        title: "Clima de Turma da semana",
        body: "Uma nova semana começou. Conte como está o clima da sua turma.",
        data: { lov: { kind: "climate", id: "climate", scope: "app" } },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 2, // 1 is Sunday
        hour: 8,
        minute: 0,
        channelId: Platform.OS === "android" ? "climate" : undefined,
      },
    });
  } catch (error) {
    console.warn("climate reminder:", error);
  }
}
