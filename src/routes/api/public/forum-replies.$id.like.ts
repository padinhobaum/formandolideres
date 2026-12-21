import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { IdInput } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/forum-replies/$id/like")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "toggleReplyLike",
        input: IdInput,
        output: z.object({ liked: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const removed = await supabase.from("reply_likes").delete().eq("reply_id", input.id).eq("user_id", userId).select("id");
          if (removed.error) throw removed.error;
          if (removed.data.length > 0) return { liked: false };
          const { error } = await supabase.from("reply_likes").insert({ reply_id: input.id, user_id: userId });
          if (error) throw error;
          return { liked: true };
        },
      }),
    ),
  },
});
