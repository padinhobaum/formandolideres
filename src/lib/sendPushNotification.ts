import { supabase } from "@/integrations/supabase/client";
import { sendPush } from "@/lib/sendPush.functions";

type PushContentType = "notice" | "forum_topic" | "material" | "video" | "live";

interface SendPushNotificationInput {
  title: string;
  body: string;
  url?: string | undefined;
  contentType: PushContentType;
  referenceId: string;
  targetUserIds?: string[] | undefined;
}

export async function sendPushNotification({
  title,
  body,
  url,
  contentType,
  referenceId,
  targetUserIds,
}: SendPushNotificationInput) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await sendPush({
      data: {
        title,
        body,
        ...(url ? { url } : {}),
        contentType,
        referenceId,
        ...(targetUserIds ? { targetUserIds } : {}),
      },
    });
  } catch (err) {
    console.error("Push notification error:", err);
  }
}
