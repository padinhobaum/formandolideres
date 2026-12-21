import { createFileRoute } from "@tanstack/react-router";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";
import { IdInput, Ok } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/forum-replies/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteForumReply",
        input: IdInput,
        output: Ok,
        handler: async ({ input, supabase }) => {
          // Row-level security lets only the author or the coordination delete.
          const { data, error } = await supabase.from("forum_replies").delete().eq("id", input.id).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Resposta não encontrada");
          return { ok: true as const };
        },
      }),
    ),
  },
});
