import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/portal";

// An Apple token is hex; a Firebase token adds ":", "_" and "-".
const Token = z.string().trim().min(32).max(4096).regex(/^[A-Za-z0-9:_.-]+$/);

export const Route = createFileRoute("/api/public/push-devices")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "registerPushDevice",
        summary: "Saves this phone's notification address under the caller's account.",
        input: z.object({ token: Token, platform: z.enum(["ios", "android"]) }),
        output: Ok,
        handler: async ({ input, userId }) => {
          // A phone belongs to whoever signed in last on it, so the row moves between accounts: a server-side write.
          const { createAdminClient } = await import("@/lib/server-supabase");
          const { error } = await createAdminClient()
            .from("push_devices")
            .upsert(
              { token: input.token, platform: input.platform, user_id: userId, updated_at: new Date().toISOString() },
              { onConflict: "token" },
            );
          if (error) throw error;
          return { ok: true as const };
        },
      }),
      apiDelete({
        name: "unregisterPushDevice",
        summary: "Stops notifications to this phone for the caller's account, as on sign-out.",
        input: z.object({ token: Token }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("push_devices").delete().eq("token", input.token).eq("user_id", userId);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
