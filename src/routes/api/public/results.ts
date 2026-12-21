import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { summarize, SurveyResult } from "@/lib/api-schemas/portal";

export const Route = createFileRoute("/api/public/results")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyResults",
        summary: "The caller's released survey results, averaged as on the website.",
        output: z.object({ surveys: z.array(SurveyResult) }),
        handler: async ({ supabase, userId }) => {
          const { data: links, error } = await supabase
            .from("survey_leaders")
            .select("surveys(id, title, bimester, results_released, created_at)")
            .eq("leader_user_id", userId);
          if (error) throw error;
          const released = links
            .flatMap((link) => (link.surveys?.results_released ? [link.surveys] : []))
            .sort((a, b) => b.created_at.localeCompare(a.created_at));
          const surveys = await Promise.all(
            released.map(async (survey) => {
              // One class answers one survey: a few dozen rows, read whole for the comments.
              const { data: rows, error: rowsError } = await supabase
                .from("survey_responses")
                .select("score_general, score_communication, contributes_environment, keeps_informed, opens_space, comments")
                .eq("survey_id", survey.id)
                .order("created_at")
                .order("id")
                .limit(1000);
              if (rowsError) throw rowsError;
              return { id: survey.id, title: survey.title, bimester: survey.bimester, ...summarize(rows) };
            }),
          );
          return { surveys };
        },
      }),
    ),
  },
});
