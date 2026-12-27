import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { LiderAiConversationSummary } from "@/lib/api-schemas/lider-ai";

export const Route = createFileRoute("/api/public/lider-ai-conversations")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLiderAiConversations",
        summary: "The caller's saved LíderAI conversations, most recent first (the latest 100).",
        output: z.object({ conversations: z.array(LiderAiConversationSummary) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("ai_conversations")
            .select("id, title, last_message_at")
            .eq("user_id", userId)
            .order("last_message_at", { ascending: false })
            .order("id")
            .limit(100);
          if (error) throw error;
          return {
            conversations: data.map((row) => ({
              id: row.id,
              title: row.title,
              lastMessageAt: new Date(row.last_message_at).toISOString(),
            })),
          };
        },
      }),
    ),
  },
});
