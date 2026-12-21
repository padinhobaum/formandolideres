import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/forum/$id/vote")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "voteForumPoll",
        summary: "Votes for a poll option, or takes the vote back when the caller already chose it.",
        input: z.object({ id: z.uuid(), optionId: z.uuid() }),
        output: z.object({ voted: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const option = await supabase.from("poll_options").select("id").eq("id", input.optionId).eq("topic_id", input.id).maybeSingle();
          if (option.error) throw option.error;
          if (!option.data) throw apiError(404, "Opção não encontrada");
          const removed = await supabase.from("poll_votes").delete().eq("option_id", input.optionId).eq("user_id", userId).select("id");
          if (removed.error) throw removed.error;
          if (removed.data.length > 0) return { voted: false };
          const { error } = await supabase.from("poll_votes").insert({ option_id: input.optionId, user_id: userId });
          if (error) throw error;
          return { voted: true };
        },
      }),
    ),
  },
});
