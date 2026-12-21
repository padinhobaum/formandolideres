import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { Reply } from "@/lib/api-schemas/portal";
import { awardXp, callerProfile, iso } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/forum/$id/replies")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createForumReply",
        input: z.object({ id: z.uuid(), content: z.string().trim().min(1).max(3000), parentReplyId: z.uuid().optional() }),
        output: Reply,
        handler: async ({ input, supabase, userId }) => {
          const me = await callerProfile(supabase, userId);
          const { data, error } = await supabase
            .from("forum_replies")
            .insert({
              topic_id: input.id,
              content: input.content,
              parent_reply_id: input.parentReplyId ?? null,
              author_id: userId,
              author_name: me.name,
              author_avatar_url: me.avatarUrl,
            })
            .select("id, parent_reply_id, content, created_at")
            .single();
          if (error) throw error;
          await awardXp(supabase, userId, me.isAdmin, "reply_topic", `${input.id}_${data.id}`, 10);
          return {
            id: data.id,
            parentId: data.parent_reply_id,
            author: { id: userId, name: me.name, avatarUrl: me.avatarUrl, isAdmin: me.isAdmin },
            content: data.content,
            imageUrl: null,
            createdAt: iso(data.created_at),
            mine: true,
            likeCount: 0,
            liked: false,
          };
        },
      }),
    ),
  },
});
