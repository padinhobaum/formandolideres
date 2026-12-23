import { createFileRoute } from "@tanstack/react-router";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { ClimateWeek, ClimateWrittenSummary } from "@/lib/api-schemas/climate";
import { readClimateWeek, requireAdminCaller, resolveWeek } from "@/lib/climate-results.server";
import { summarizeClimateComments } from "@/lib/climate-summary.server";

export const Route = createFileRoute("/api/public/climate-summary")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "summarizeClimate",
        summary: "Writes a summary of the comments leaders left in one week of Clima de Turma, for the coordination.",
        input: ClimateWeek,
        output: ClimateWrittenSummary,
        handler: async ({ input, supabase, userId }) => {
          await requireAdminCaller(supabase, userId);
          const { weekStart } = resolveWeek(input.weekStart);
          const { current, names } = await readClimateWeek(supabase, weekStart);
          return { summary: await summarizeClimateComments(current, names, weekStart) };
        },
      }),
    ),
  },
});
