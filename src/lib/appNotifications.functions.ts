import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { APP_NOTIFICATION_PATHS } from "@/lib/app-notifications";
import { requireAdmin } from "@/lib/server-supabase";

const InputSchema = z
  .object({
    title: z.string().trim().min(1).max(60),
    body: z.string().trim().min(1).max(180),
    audience: z.enum(["all", "leaders", "admins", "users"]),
    targetUserIds: z.array(z.string().uuid()).max(500).optional(),
    path: z.enum(APP_NOTIFICATION_PATHS),
  })
  .refine((input) => input.audience !== "users" || (input.targetUserIds?.length ?? 0) > 0, {
    message: "Escolha ao menos uma pessoa",
  });

/** Queues a notification written by the coordination; the database hands it to the sender. */
export const sendAppNotification = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const { admin, user } = await requireAdmin(getRequestHeader("Authorization"));
    const { data: row, error } = await admin
      .from("push_dispatches")
      .insert({
        kind: "manual",
        title: data.title,
        body: data.body,
        path: data.path || null,
        audience: data.audience,
        target_user_ids: data.audience === "users" ? (data.targetUserIds ?? []) : null,
        created_by: user.id,
      })
      .select("id")
      .single();
    if (error) {
      console.error("sendAppNotification", error);
      throw new Error("Não foi possível enviar a notificação");
    }
    return { id: row.id as string };
  });
