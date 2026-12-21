import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { IdInput } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/notices/$id/relay")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "relayNotice",
        summary: "Records that the caller passed the notice on to their class.",
        input: IdInput,
        output: z.object({ relayed: z.literal(true), relayCount: z.number().int() }),
        handler: async ({ input, supabase, userId }) => {
          const existing = await supabase.from("notice_relays").select("id").eq("notice_id", input.id).eq("user_id", userId).limit(1);
          if (existing.error) throw existing.error;
          if (existing.data.length === 0) {
            const { error } = await supabase.from("notice_relays").insert({ notice_id: input.id, user_id: userId });
            if (error) throw error;
          }
          const { count, error } = await supabase
            .from("notice_relays")
            .select("id", { count: "exact", head: true })
            .eq("notice_id", input.id);
          if (error) throw error;
          return { relayed: true as const, relayCount: count ?? 1 };
        },
      }),
    ),
  },
});
