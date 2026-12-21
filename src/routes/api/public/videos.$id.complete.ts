import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { IdInput } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/videos/$id/complete")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "completeVideoLesson",
        input: IdInput,
        output: z.object({ alreadyCompleted: z.boolean(), xpEarned: z.number().int() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("complete_video_lesson", { _lesson_id: input.id });
          if (error) throw error;
          const result = data && typeof data === "object" && !Array.isArray(data) ? data : {};
          const xp = result["xp_total"];
          return { alreadyCompleted: result["already_completed"] === true, xpEarned: typeof xp === "number" ? xp : 0 };
        },
      }),
    ),
  },
});
