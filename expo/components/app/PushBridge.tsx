import { router, useRootNavigationState } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { getMe } from "@/lib/api.gen";
import { type NotificationEvent, useNotificationPermission } from "@/lib/os/notifications";
import { appNotifications, type PushKind, routeFor, syncClimateReminder, syncPushDevice } from "@/lib/push";
import { useSession } from "@/lib/supabase-auth";

/**
 * Mounted once in the root layout: asks to send notifications after sign-in, keeps this phone registered
 * for the signed-in account, schedules the weekly Clima de Turma reminder and opens the screen a tapped
 * notification is about.
 */
export function PushBridge() {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const { allowed } = useNotificationPermission();
  const ready = useRootNavigationState()?.key != null;
  // Whether this account answers the Clima de Turma: a leader with a class. Null until the profile arrives.
  const [answersClimate, setAnswersClimate] = useState<boolean | null>(null);

  useEffect(() => {
    setAnswersClimate(null);
    if (!userId) return;
    let live = true;
    getMe()
      .then((me) => {
        if (live && me && typeof me === "object") setAnswersClimate(!me.isAdmin && !!me.className);
      })
      .catch(() => undefined); // tried again the next time the app opens
    return () => {
      live = false;
    };
  }, [userId]);

  useEffect(() => {
    if (userId && allowed) void syncPushDevice(userId);
  }, [userId, allowed]);

  useEffect(() => {
    if (!allowed || !userId || answersClimate === null) return;
    void syncClimateReminder(answersClimate);
  }, [allowed, userId, answersClimate]);

  const waiting = useRef<string[]>([]);
  useEffect(() => {
    if (ready) waiting.current.splice(0).forEach((route) => router.navigate(route as never));
  }, [ready]);
  const open = useCallback(
    (kind: PushKind) => (event: NotificationEvent) => {
      if (event.action !== "open") return;
      const route = routeFor(kind, event.id, event.data);
      if (ready) router.navigate(route as never);
      else waiting.current.push(route);
    },
    [ready],
  );
  appNotifications.useAction("notice", open("notice"));
  appNotifications.useAction("article", open("article"));
  appNotifications.useAction("video", open("video"));
  appNotifications.useAction("live", open("live"));
  appNotifications.useAction("forum", open("forum"));
  appNotifications.useAction("climate", open("climate"));
  appNotifications.useAction("manual", open("manual"));

  return (
    <NotificationPrimer
      when={userId != null && answersClimate !== null}
      symbol="bell.badge"
      title="Fique por dentro"
      body="Avisamos quando sair um aviso, artigo, videoaula ou tópico novo, quando uma transmissão começar e quando o Clima de Turma da semana abrir."
    />
  );
}
