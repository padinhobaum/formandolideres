import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/reports/$id")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "resolveReport",
        summary: "Closes a report; with removeContent the reported post or comment is deleted too. Coordination only.",
        input: z.object({ id: z.uuid(), removeContent: z.boolean() }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          // Row-level security lets only the coordination update a report, so anyone else matches no row.
          const { data, error } = await supabase
            .from("content_reports")
            .update({ resolved_at: new Date().toISOString() })
            .eq("id", input.id)
            .select("kind, target_id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Denúncia não encontrada");
          if (input.removeContent) {
            const removal =
              data.kind === "forum_topic"
                ? await supabase.from("forum_topics").delete().eq("id", data.target_id)
                : data.kind === "forum_reply"
                  ? await supabase.from("forum_replies").delete().eq("id", data.target_id)
                  : await supabase.from("notice_comments").delete().eq("id", data.target_id);
            if (removal.error) throw removal.error;
          }
          return { ok: true as const };
        },
      }),
    ),
  },
});
