import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server-supabase";

const InputSchema = z.object({
  weekLabel: z.string().max(200).optional(),
  average: z.number().optional(),
  total: z.number().optional(),
  comments: z
    .array(
      z.object({
        class_name: z.string().max(100),
        mood_score: z.number(),
        comment: z.string().max(2000),
      }),
    )
    .max(1000)
    .optional(),
});

export type ClimateSummary = {
  resumo: string;
  temas: string[];
  pontos_atencao: string[];
  acoes: string[];
};

export const climateSummary = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<{ summary: ClimateSummary | null }> => {
    await requireAdmin(getRequestHeader("Authorization"));

    const { weekLabel, average, total, comments } = data;
    const list = (comments ?? []).filter((c) => c.comment?.trim());
    if (list.length === 0) return { summary: null };

    const LOVABLE_API_KEY = process.env["LOVABLE_API_KEY"];
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY não configurada");

    const body = list
      .map((c) => `- [Sala ${c.class_name} | nota ${c.mood_score}/5] ${c.comment.trim()}`)
      .join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3.7-flash",
        messages: [
          {
            role: "system",
            content:
              "Você é um analista educacional do programa Formando Líderes. Recebe comentários semanais escritos por líderes de sala sobre o clima da turma e produz um resumo executivo para gestores escolares. Responda SEMPRE em português brasileiro, em JSON válido, sem markdown.",
          },
          {
            role: "user",
            content: `Semana: ${weekLabel ?? "-"}. Respostas: ${total ?? list.length}. Média geral: ${average?.toFixed?.(1) ?? "-"}/5.

Comentários escritos dos líderes:
${body}

Retorne APENAS um JSON com este formato:
{"resumo":"2 a 4 frases resumindo o sentimento geral e os assuntos mais citados","temas":["tema recorrente 1","tema 2","tema 3"],"pontos_atencao":["ponto crítico 1","ponto 2"],"acoes":["ação prática e específica que o gestor pode tomar nesta semana","ação 2","ação 3"]}`,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("AI gateway error", res.status, text);
      throw new Error(
        res.status === 429
          ? "Muitas requisições à IA. Tente novamente em alguns segundos."
          : res.status === 402
            ? "Créditos de IA insuficientes para gerar o resumo."
            : "Erro no serviço de IA.",
      );
    }

    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json?.choices?.[0]?.message?.content ?? "";
    try {
      return { summary: JSON.parse(content) as ClimateSummary };
    } catch {
      return { summary: { resumo: content, temas: [], pontos_atencao: [], acoes: [] } };
    }
  });
