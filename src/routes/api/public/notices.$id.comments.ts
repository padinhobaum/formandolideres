import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { Comment } from "@/lib/api-schemas/portal";
import { callerProfile, iso } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/notices/$id/comments")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createNoticeComment",
        input: z.object({ id: z.uuid(), content: z.string().trim().min(1).max(2000), parentId: z.uuid().optional() }),
        output: Comment,
        handler: async ({ input, supabase, userId }) => {
          const me = await callerProfile(supabase, userId);
          const { data, error } = await supabase
            .from("notice_comments")
            .insert({
              notice_id: input.id,
              author_id: userId,
              author_name: me.name,
              author_avatar_url: me.avatarUrl,
              content: input.content,
              parent_id: input.parentId ?? null,
            })
            .select("id, parent_id, content, created_at")
            .single();
          if (error) throw error;
          return {
            id: data.id,
            parentId: data.parent_id,
            author: { id: userId, name: me.name, avatarUrl: me.avatarUrl, isAdmin: me.isAdmin },
            content: data.content,
            createdAt: iso(data.created_at),
            mine: true,
          };
        },
      }),
    ),
  },
});
