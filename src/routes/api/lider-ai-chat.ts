import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LIDER_AI_SYSTEM_PROMPT } from "@/lib/lider-ai-prompt";
import { getCaller } from "@/lib/server-supabase";

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(8000),
      }),
    )
    .min(1)
    .max(100),
});

const SYSTEM_PROMPT = LIDER_AI_SYSTEM_PROMPT;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/lider-ai-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // Only signed-in users may use the assistant.
          const user = await getCaller(request.headers.get("Authorization"));
          if (!user) return json({ error: "Não autenticado" }, 401);

          const parsed = BodySchema.safeParse(await request.json());
          if (!parsed.success) return json({ error: "Mensagens inválidas" }, 400);

          const LOVABLE_API_KEY = process.env["LOVABLE_API_KEY"];
          if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

          const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [{ role: "system", content: SYSTEM_PROMPT }, ...parsed.data.messages],
              stream: true,
            }),
          });

          if (!response.ok) {
            if (response.status === 429) {
              return json({ error: "Muitas requisições. Tente novamente em alguns segundos." }, 429);
            }
            if (response.status === 402) {
              return json({ error: "Créditos insuficientes para IA." }, 402);
            }
            const t = await response.text();
            console.error("AI gateway error:", response.status, t);
            return json({ error: "Erro no serviço de IA" }, 500);
          }

          return new Response(response.body, {
            headers: { "Content-Type": "text/event-stream" },
          });
        } catch (e) {
          console.error("lider-ai-chat error:", e);
          return json({ error: "Erro no serviço de IA" }, 500);
        }
      },
    },
  },
});
