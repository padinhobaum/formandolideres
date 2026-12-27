import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { LiderAiConversation } from "@/lib/api-schemas/lider-ai";

const PAGE = 1000;

export const Route = createFileRoute("/api/public/lider-ai-conversations/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLiderAiConversation",
        summary: "One saved LíderAI conversation of the caller, with its messages in order.",
        input: z.object({ id: z.uuid() }),
        output: LiderAiConversation,
        handler: async ({ input, supabase }) => {
          const { data: conversation, error } = await supabase
            .from("ai_conversations")
            .select("id, title")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!conversation) throw apiError(404, "Conversa não encontrada");
          const messages: z.input<typeof LiderAiConversation>["messages"] = [];
          for (let from = 0; ; from += PAGE) {
            const { data, error: pageError } = await supabase
              .from("ai_messages")
              .select("id, role, content")
              .eq("conversation_id", input.id)
              .order("created_at")
              .order("id")
              .range(from, from + PAGE - 1);
            if (pageError) throw pageError;
            for (const row of data) {
              messages.push({ id: row.id, role: row.role === "user" ? "user" : "assistant", content: row.content });
            }
            if (data.length < PAGE) break;
          }
          return { id: conversation.id, title: conversation.title, messages };
        },
      }),
      apiDelete({
        name: "deleteLiderAiConversation",
        summary: "Deletes one saved LíderAI conversation of the caller and its messages.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("ai_conversations").delete().eq("id", input.id).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Conversa não encontrada");
          return { deleted: true };
        },
      }),
    ),
  },
});
