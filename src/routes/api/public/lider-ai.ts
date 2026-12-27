import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { LIDER_AI_MODEL, LIDER_AI_SYSTEM_PROMPT } from "@/lib/lider-ai-prompt";

export const Route = createFileRoute("/api/public/lider-ai")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askLiderAi",
        summary: "Sends the conversation so far to the LíderAI and returns its next answer.",
        input: z.object({
          messages: z
            .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) }))
            .min(1)
            .max(100),
          // Left out by builds from before the history: nothing is stored. null opens a new conversation.
          conversationId: z.uuid().nullable().optional(),
        }),
        output: z.object({ reply: z.string(), conversationId: z.uuid().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { conversationExists, saveExchange } = await import("@/lib/lider-ai-history.server");
          const question = input.messages[input.messages.length - 1];
          if (input.conversationId && !(await conversationExists(supabase, input.conversationId))) {
            throw apiError(404, "Conversa não encontrada");
          }
          const { GatewayError, RateLimitError, PaymentRequiredError, streamChatCompletion } = await import("@lovable.dev/ai-gateway");
          try {
            const stream = await streamChatCompletion({
              model: LIDER_AI_MODEL,
              messages: [
                { role: "system", content: LIDER_AI_SYSTEM_PROMPT },
                ...input.messages.map(({ role, content }) => ({ role, content })),
              ],
            });
            // Read to the end here: the phone shows the whole answer at once.
            let reply = "";
            for await (const event of stream) {
              if ("choices" in event) reply += event.choices[0]?.delta.content ?? "";
            }
            if (!reply.trim()) throw apiError(502, "O LíderAI não respondeu");
            const conversationId =
              input.conversationId !== undefined && question?.role === "user"
                ? await saveExchange(supabase, userId, input.conversationId, question.content, reply.trim())
                : null;
            return { reply: reply.trim(), conversationId };
          } catch (cause) {
            if (cause instanceof RateLimitError) throw apiError(429, "Muitas perguntas em pouco tempo");
            if (cause instanceof PaymentRequiredError) throw apiError(402, "LíderAI indisponível");
            if (cause instanceof GatewayError) {
              console.error("askLiderAi", cause.code, cause.httpStatus);
              throw apiError(502, "LíderAI indisponível");
            }
            throw cause;
          }
        },
      }),
    ),
  },
});
