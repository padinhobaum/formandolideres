// The written summary of a week's Clima de Turma comments, for the phone app's full report.
import { apiError } from "@/lib/api-route";
import type { ClimateRow } from "@/lib/climate-report";

export type ClimateWrittenSummary = { resumo: string; temas: string[]; pontosAtencao: string[]; acoes: string[] };

const list = { type: "array", items: { type: "string" } } as const;

const SCHEMA = {
  type: "object",
  properties: { resumo: { type: "string" }, temas: list, pontosAtencao: list, acoes: list },
  required: ["resumo", "temas", "pontosAtencao", "acoes"],
  additionalProperties: false,
} as const;

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim() !== "") : [];

export async function summarizeClimateComments(
  rows: ClimateRow[],
  names: Record<string, string>,
  weekStart: string,
): Promise<ClimateWrittenSummary | null> {
  const written = rows.filter((row) => row.comment?.trim());
  if (written.length === 0) return null;
  const average = rows.reduce((sum, row) => sum + row.mood_score, 0) / rows.length;
  const comments = written
    .map(
      (row) =>
        `- [Sala ${row.class_name} | nota ${row.mood_score}/5] [${names[row.user_id] || "Líder"}] ${row.comment?.trim() ?? ""}`,
    )
    .join("\n");

  const { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } = await import("@lovable.dev/ai-gateway");
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      input: [
        {
          role: "system",
          content:
            "Você é um analista educacional do programa Formando Líderes. Recebe comentários semanais escritos por líderes de sala sobre o clima da turma e produz um resumo executivo para gestores escolares. Responda sempre em português brasileiro, em JSON.",
        },
        {
          role: "user",
          content: `Semana iniciada em ${weekStart}. Respostas: ${rows.length}. Média geral: ${average.toFixed(1)}/5.

Comentários escritos dos líderes:
${comments}

Responda em JSON com: "resumo" (2 a 4 frases sobre o sentimento geral e os assuntos mais citados), "temas" (temas recorrentes), "pontosAtencao" (pontos críticos) e "acoes" (ações práticas e específicas que o gestor pode tomar nesta semana).`,
        },
      ],
      text: { format: { type: "json_schema", name: "resumo_clima", schema: SCHEMA, strict: true } },
    });
    // Read to the end here: the phone shows the whole summary at once.
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.completed") completed = true;
    }
    if (!completed || !text.trim()) throw apiError(502, "Resumo indisponível");
    const parsed = JSON.parse(text) as Record<string, unknown>;
    return {
      resumo: typeof parsed["resumo"] === "string" ? parsed["resumo"] : "",
      temas: strings(parsed["temas"]),
      pontosAtencao: strings(parsed["pontosAtencao"]),
      acoes: strings(parsed["acoes"]),
    };
  } catch (cause) {
    if (cause instanceof RateLimitError) throw apiError(429, "Muitos pedidos em pouco tempo");
    if (cause instanceof PaymentRequiredError) throw apiError(402, "Resumo indisponível");
    if (cause instanceof GatewayError) {
      console.error("summarizeClimate", cause.code, cause.httpStatus);
      throw apiError(502, "Resumo indisponível");
    }
    if (cause instanceof SyntaxError) throw apiError(502, "Resumo indisponível");
    throw cause;
  }
}
