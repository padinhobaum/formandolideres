import { createFileRoute } from "@tanstack/react-router";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { IdInput, Ok, TopicDetail } from "@/lib/api-schemas/portal";
import { adminIds, blockedIds, iso, toAuthor, TOPIC_COLUMNS, toTopicSummary } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/forum/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getForumTopic",
        input: IdInput,
        output: TopicDetail,
        handler: async ({ input, supabase, userId }) => {
          const [topic, replies, options, admins, blocked] = await Promise.all([
            supabase.from("forum_topics").select(TOPIC_COLUMNS).eq("id", input.id).maybeSingle(),
            supabase
              .from("forum_replies")
              .select("id, parent_reply_id, author_id, author_name, author_avatar_url, content, image_url, created_at")
              .eq("topic_id", input.id)
              .order("created_at")
              .order("id")
              .limit(1000),
            supabase.from("poll_options").select("id, label").eq("topic_id", input.id).order("sort_order").order("id"),
            adminIds(supabase),
            blockedIds(supabase, userId),
          ]);
          if (topic.error) throw topic.error;
          if (!topic.data || blocked.has(topic.data.author_id)) throw apiError(404, "Tópico não encontrado");
          if (replies.error) throw replies.error;
          const visible = replies.data.filter((row) => !blocked.has(row.author_id));
          const optionIds = (options.data ?? []).map((row) => row.id);
          const [likes, votes] = await Promise.all([
            visible.length
              ? supabase.from("reply_likes").select("reply_id, user_id").in("reply_id", visible.map((row) => row.id)).limit(10000)
              : null,
            optionIds.length
              ? supabase.from("poll_votes").select("option_id, user_id").in("option_id", optionIds).limit(10000)
              : null,
          ]);
          return {
            ...toTopicSummary(topic.data, admins, userId, visible.length),
            content: topic.data.content,
            poll: (options.data ?? []).map((option) => {
              const mine = (votes?.data ?? []).filter((vote) => vote.option_id === option.id);
              return {
                id: option.id,
                label: option.label,
                votes: mine.length,
                voted: mine.some((vote) => vote.user_id === userId),
              };
            }),
            replies: visible.map((row) => {
              const liked = (likes?.data ?? []).filter((like) => like.reply_id === row.id);
              return {
                id: row.id,
                parentId: row.parent_reply_id,
                author: toAuthor(row, admins),
                content: row.content,
                imageUrl: row.image_url,
                createdAt: iso(row.created_at),
                mine: row.author_id === userId,
                likeCount: liked.length,
                liked: liked.some((like) => like.user_id === userId),
              };
            }),
          };
        },
      }),
      apiDelete({
        name: "deleteForumTopic",
        input: IdInput,
        output: Ok,
        handler: async ({ input, supabase }) => {
          // Row-level security lets only the author or the coordination delete.
          const { data, error } = await supabase.from("forum_topics").delete().eq("id", input.id).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Tópico não encontrado");
          return { ok: true as const };
        },
      }),
    ),
  },
});
