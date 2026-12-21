import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { bannerColor, NoticeSummary } from "@/lib/api-schemas/portal";
import { climateWeekStart } from "@/lib/climate-week";
import { adminIds, NOTICE_COLUMNS, toNoticeSummary } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/home")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHome",
        output: z.object({
          banners: z.array(
            z.object({
              id: z.uuid(),
              title: z.string().nullable(),
              mediaUrl: z.string(),
              isVideo: z.boolean(),
              buttonText: z.string().nullable(),
              buttonUrl: z.string().nullable(),
              // Always a #rrggbb color: the banner's own, or the portal's blue.
              highlightColor: z.string(),
              category: z.string().nullable(),
            }),
          ),
          notices: z.array(NoticeSummary),
          events: z.array(
            z.object({
              id: z.uuid(),
              title: z.string(),
              date: z.iso.date(),
              time: z.string().nullable(),
              description: z.string().nullable(),
            }),
          ),
          liveTitle: z.string().nullable(),
          // True while a leader with a class has not answered this week's Clima de Turma.
          climatePending: z.boolean(),
          xp: z.object({ total: z.number().int(), level: z.number().int() }).nullable(),
          // Surveys whose results the coordination released to the caller; empty for the coordination.
          releasedResultIds: z.array(z.uuid()),
        }),
        handler: async ({ supabase, userId }) => {
          const now = new Date().toISOString();
          const weekStart = climateWeekStart();
          const [banners, notices, reads, events, live, admins, profile, climate, xp, surveys] = await Promise.all([
            supabase
              .from("banners")
              .select("id, title, media_url, media_type, button_text, button_url, ends_at, highlight_color, category")
              .lte("starts_at", now)
              .order("created_at", { ascending: false })
              .limit(10),
            supabase
              .from("notices")
              .select(NOTICE_COLUMNS)
              .order("is_pinned", { ascending: false })
              .order("created_at", { ascending: false })
              .order("id")
              .limit(3),
            supabase.from("notice_reads").select("notice_id").eq("user_id", userId),
            supabase
              .from("events")
              .select("id, title, event_date, event_time, description")
              .gte("event_date", weekStart)
              .order("event_date")
              .order("id")
              .limit(20),
            supabase.from("live_streams").select("title").eq("is_active", true).limit(1),
            adminIds(supabase),
            supabase.from("profiles").select("class_name").eq("user_id", userId).maybeSingle(),
            supabase.from("class_climate_responses").select("id").eq("user_id", userId).eq("week_start", weekStart).limit(1),
            supabase.from("user_xp").select("total_xp, level").eq("user_id", userId).maybeSingle(),
            supabase.from("survey_leaders").select("surveys(id, results_released)").eq("leader_user_id", userId),
          ]);
          if (banners.error) throw banners.error;
          if (notices.error) throw notices.error;
          const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
          const read = new Set((reads.data ?? []).map((row) => row.notice_id));
          const isAdmin = admins.has(userId);
          return {
            banners: banners.data
              .filter((row) => !row.ends_at || row.ends_at > now)
              .map((row) => ({
                id: row.id,
                title: row.title || null,
                mediaUrl: row.media_url,
                isVideo: row.media_type === "video",
                buttonText: row.button_text || null,
                buttonUrl: row.button_url || null,
                highlightColor: bannerColor(row.highlight_color),
                category: row.category?.trim() || null,
              })),
            notices: notices.data.map((row) => toNoticeSummary(row, read)),
            events: (events.data ?? [])
              .filter((row) => row.event_date >= today)
              .slice(0, 5)
              .map((row) => ({
                id: row.id,
                title: row.title,
                date: row.event_date,
                time: row.event_time ? row.event_time.slice(0, 5) : null,
                description: row.description || null,
              })),
            liveTitle: live.data?.[0]?.title ?? null,
            climatePending: !isAdmin && Boolean(profile.data?.class_name?.trim()) && (climate.data ?? []).length === 0,
            // Gamification is off for the coordination.
            xp: isAdmin ? null : { total: xp.data?.total_xp ?? 0, level: xp.data?.level ?? 1 },
            releasedResultIds: isAdmin
              ? []
              : (surveys.data ?? []).flatMap((link) => (link.surveys?.results_released ? [link.surveys.id] : [])),
          };
        },
      }),
    ),
  },
});
