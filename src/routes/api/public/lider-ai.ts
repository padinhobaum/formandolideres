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
        }),
        output: z.object({ reply: z.string() }),
        handler: async ({ input }) => {
          const { GatewayError, RateLimitError, PaymentRequiredError, streamChatCompletion } = await import("@lovable.dev/ai-gateway");
          try {
            const stream = await streamChatCompletion({
              model: LIDER_AI_MODEL,
              messages: [{ role: "system", content: LIDER_AI_SYSTEM_PROMPT }, ...input.messages],
            });
            // Read to the end here: the phone shows the whole answer at once.
            let reply = "";
            for await (const event of stream) {
              if ("choices" in event) reply += event.choices[0]?.delta.content ?? "";
            }
            if (!reply.trim()) throw apiError(502, "A LíderAI não respondeu");
            return { reply: reply.trim() };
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
