import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ForumCategory, Stamp, TopicSummary } from "@/lib/api-schemas/portal";
import { adminIds, awardXp, blockedIds, callerProfile, TOPIC_COLUMNS, toTopicSummary } from "@/lib/portal.server";

const PAGE = 30;

export const Route = createFileRoute("/api/public/forum")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listForumTopics",
        input: z.object({
          categoryId: z.uuid().optional(),
          // Pass the previous page's nextBefore to read older topics.
          before: Stamp.optional(),
        }),
        output: z.object({
          categories: z.array(ForumCategory),
          topics: z.array(TopicSummary),
          nextBefore: Stamp.nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          let recent = supabase
            .from("forum_topics")
            .select(TOPIC_COLUMNS)
            .eq("is_pinned", false)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(PAGE);
          if (input.categoryId) recent = recent.eq("category_id", input.categoryId);
          if (input.before) recent = recent.lt("created_at", input.before);
          // Pinned topics lead the first page only.
          let pinned = supabase
            .from("forum_topics")
            .select(TOPIC_COLUMNS)
            .eq("is_pinned", true)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(input.before ? 0 : 20);
          if (input.categoryId) pinned = pinned.eq("category_id", input.categoryId);
          const [categories, recentRows, pinnedRows, admins, blocked] = await Promise.all([
            supabase.from("forum_categories").select("id, name, color").order("sort_order").order("id"),
            recent,
            pinned,
            adminIds(supabase),
            blockedIds(supabase, userId),
          ]);
          if (categories.error) throw categories.error;
          if (recentRows.error) throw recentRows.error;
          if (pinnedRows.error) throw pinnedRows.error;
          const rows = [...pinnedRows.data, ...recentRows.data].filter((row) => !blocked.has(row.author_id));
          const counts = new Map<string, number>();
          if (rows.length > 0) {
            const replies = await supabase
              .from("forum_replies")
              .select("topic_id")
              .in("topic_id", rows.map((row) => row.id))
              .limit(5000);
            for (const reply of replies.data ?? []) counts.set(reply.topic_id, (counts.get(reply.topic_id) ?? 0) + 1);
          }
          const last = recentRows.data[recentRows.data.length - 1];
          return {
            categories: categories.data,
            topics: rows.map((row) => toTopicSummary(row, admins, userId, counts.get(row.id) ?? 0)),
            nextBefore: recentRows.data.length === PAGE && last ? new Date(last.created_at).toISOString() : null,
          };
        },
      }),
      apiPost({
        name: "createForumTopic",
        input: z.object({
          title: z.string().trim().min(3).max(200),
          content: z.string().trim().min(1).max(5000),
          categoryId: z.uuid().optional(),
        }),
        output: TopicSummary,
        handler: async ({ input, supabase, userId }) => {
          const me = await callerProfile(supabase, userId);
          const { data, error } = await supabase
            .from("forum_topics")
            .insert({
              title: input.title,
              content: input.content,
              category_id: input.categoryId ?? null,
              author_id: userId,
              author_name: me.name,
              author_avatar_url: me.avatarUrl,
            })
            .select(TOPIC_COLUMNS)
            .single();
          if (error) throw error;
          await awardXp(supabase, userId, me.isAdmin, "create_topic", data.id, 20);
          return toTopicSummary(data, me.isAdmin ? new Set([userId]) : new Set(), userId, 0);
        },
      }),
    ),
  },
});
