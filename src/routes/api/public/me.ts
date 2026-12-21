import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Me } from "@/lib/api-schemas/climate";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: async ({ supabase, userId }) => {
          const [profile, roles, surveys] = await Promise.all([
            supabase.from("profiles").select("full_name, class_name, avatar_url").eq("user_id", userId).maybeSingle(),
            supabase.from("user_roles").select("role").eq("user_id", userId),
            supabase.from("survey_leaders").select("surveys(results_released)").eq("leader_user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          if (roles.error) throw roles.error;
          return {
            userId,
            fullName: profile.data?.full_name || "Líder",
            className: profile.data?.class_name ?? null,
            avatarUrl: profile.data?.avatar_url ?? null,
            isAdmin: roles.data.some((row) => row.role === "admin"),
            // A failed read here only hides the results shortcut.
            hasReleasedResults: (surveys.data ?? []).some((row) => row.surveys?.results_released === true),
          };
        },
      }),
    ),
  },
});
