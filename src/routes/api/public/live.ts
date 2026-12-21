import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/live")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLive",
        output: z.object({
          stream: z
            .object({ id: z.uuid(), title: z.string(), description: z.string().nullable(), url: z.string(), platform: z.string() })
            .nullable(),
        }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("live_streams")
            .select("id, title, description, stream_url, platform")
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(1);
          if (error) throw error;
          const row = data[0];
          return {
            stream: row
              ? { id: row.id, title: row.title, description: row.description || null, url: row.stream_url, platform: row.platform }
              : null,
          };
        },
      }),
    ),
  },
});
