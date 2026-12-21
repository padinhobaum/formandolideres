import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Playlist } from "@/lib/api-schemas/portal";
import { getYouTubeThumbnail } from "@/lib/youtube";

export const Route = createFileRoute("/api/public/videos")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listVideoPlaylists",
        output: z.object({ playlists: z.array(Playlist) }),
        handler: async ({ supabase, userId }) => {
          const [playlists, lessons, done] = await Promise.all([
            supabase
              .from("video_playlists")
              .select("id, title, description, cover_url")
              .eq("is_published", true)
              .order("sort_order")
              .order("id")
              .limit(200),
            supabase
              .from("video_lessons")
              .select("id, playlist_id, title, description, video_url, thumbnail_url, duration_seconds, xp_reward, extra_material_url")
              .order("sort_order")
              .order("id")
              .limit(1000),
            supabase.from("video_completions").select("lesson_id").eq("user_id", userId),
          ]);
          if (playlists.error) throw playlists.error;
          if (lessons.error) throw lessons.error;
          const completed = new Set((done.data ?? []).map((row) => row.lesson_id));
          return {
            playlists: playlists.data.map((playlist) => ({
              id: playlist.id,
              title: playlist.title,
              description: playlist.description || null,
              coverUrl: playlist.cover_url || null,
              lessons: lessons.data
                .filter((lesson) => lesson.playlist_id === playlist.id)
                .map((lesson) => ({
                  id: lesson.id,
                  title: lesson.title,
                  description: lesson.description || null,
                  videoUrl: lesson.video_url,
                  thumbnailUrl: lesson.thumbnail_url || getYouTubeThumbnail(lesson.video_url),
                  durationSeconds: lesson.duration_seconds,
                  xpReward: lesson.xp_reward ?? 0,
                  extraMaterialUrl: lesson.extra_material_url || null,
                  completed: completed.has(lesson.id),
                })),
            })),
          };
        },
      }),
    ),
  },
});
