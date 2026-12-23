import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ClimateResults, ClimateWeek } from "@/lib/api-schemas/climate";
import { buildClimateReport } from "@/lib/climate-report";
import { readClimateWeek, requireAdminCaller, resolveWeek } from "@/lib/climate-results.server";

export const Route = createFileRoute("/api/public/climate-results")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getClimateResults",
        summary: "One week of Clima de Turma answers from every class, for the coordination.",
        input: ClimateWeek,
        output: ClimateResults,
        handler: async ({ input, supabase, userId }) => {
          await requireAdminCaller(supabase, userId);
          const week = resolveWeek(input.weekStart);
          const { current, previous, names } = await readClimateWeek(supabase, week.weekStart);
          return { ...week, ...buildClimateReport(current, previous, names) };
        },
      }),
    ),
  },
});
