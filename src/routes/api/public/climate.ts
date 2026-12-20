import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ClimateOverview, ClimateResponse, ClimateSubmission } from "@/lib/api-schemas/climate";
import { climateWeekStart } from "@/lib/climate-week";

const COLUMNS = "id, week_start, mood_score, comment, created_at";

type Row = { id: string; week_start: string; mood_score: number; comment: string | null; created_at: string };

const toResponse = (row: Row) => ({
  id: row.id,
  weekStart: row.week_start,
  moodScore: row.mood_score,
  comment: row.comment,
  createdAt: new Date(row.created_at).toISOString(),
});

export const Route = createFileRoute("/api/public/climate")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getClimate",
        output: ClimateOverview,
        handler: async ({ supabase, userId }) => {
          const weekStart = climateWeekStart();
          const [responses, roles, profile] = await Promise.all([
            supabase
              .from("class_climate_responses")
              .select(COLUMNS)
              .eq("user_id", userId)
              .order("week_start", { ascending: false })
              .order("id", { ascending: true })
              .limit(27),
            supabase.from("user_roles").select("role").eq("user_id", userId),
            supabase.from("profiles").select("class_name").eq("user_id", userId).maybeSingle(),
          ]);
          if (responses.error) throw responses.error;
          if (roles.error) throw roles.error;
          if (profile.error) throw profile.error;
          const rows = responses.data.map(toResponse);
          const isAdmin = roles.data.some((row) => row.role === "admin");
          return {
            weekStart,
            blocked: isAdmin ? ("admin" as const) : profile.data?.class_name ? null : ("no_class" as const),
            current: rows.find((row) => row.weekStart === weekStart) ?? null,
            history: rows.filter((row) => row.weekStart !== weekStart).slice(0, 26),
          };
        },
      }),
      apiPost({
        name: "submitClimate",
        input: ClimateSubmission,
        output: ClimateResponse,
        handler: async ({ input, supabase, userId }) => {
          const [roles, profile] = await Promise.all([
            supabase.from("user_roles").select("role").eq("user_id", userId),
            supabase.from("profiles").select("class_name").eq("user_id", userId).maybeSingle(),
          ]);
          if (roles.error) throw roles.error;
          if (profile.error) throw profile.error;
          if (roles.data.some((row) => row.role === "admin")) throw apiError(403, "Admins do not answer");
          const className = profile.data?.class_name;
          if (!className) throw apiError(422, "No class on profile");

          const { data, error } = await supabase
            .from("class_climate_responses")
            .insert({
              user_id: userId,
              class_name: className,
              mood_score: input.moodScore,
              comment: input.comment || null,
              week_start: climateWeekStart(),
            })
            .select(COLUMNS)
            .single();
          if (error) throw error; // a second answer in the week is the unique constraint: 409

          // "Parabéns por colaborar!" email; a failed send never undoes the answer.
          try {
            const sent = await supabase.functions.invoke("send-climate-confirmation", { body: { responseId: data.id } });
            if (sent.error) console.error("[api] submitClimate: confirmation email failed", sent.error);
          } catch (sendError) {
            console.error("[api] submitClimate: confirmation email failed", sendError);
          }
          return toResponse(data);
        },
      }),
    ),
  },
});
