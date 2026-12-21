import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { IdInput, NoticeDetail } from "@/lib/api-schemas/portal";
import { adminIds, blockedIds, iso, NOTICE_COLUMNS, toAuthor, toNoticeSummary } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/notices/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getNotice",
        input: IdInput,
        output: NoticeDetail,
        handler: async ({ input, supabase, userId }) => {
          const [notice, comments, relays, admins, blocked] = await Promise.all([
            supabase.from("notices").select(`${NOTICE_COLUMNS}, cta_buttons`).eq("id", input.id).maybeSingle(),
            supabase
              .from("notice_comments")
              .select("id, parent_id, author_id, author_name, author_avatar_url, content, created_at")
              .eq("notice_id", input.id)
              .order("created_at")
              .order("id")
              .limit(500),
            supabase.from("notice_relays").select("user_id").eq("notice_id", input.id),
            adminIds(supabase),
            blockedIds(supabase, userId),
          ]);
          if (notice.error) throw notice.error;
          if (!notice.data) throw apiError(404, "Aviso não encontrado");
          if (comments.error) throw comments.error;
          // Opening a notice marks it as read, as on the website; a failure only leaves it unread.
          await supabase
            .from("notice_reads")
            .upsert({ notice_id: input.id, user_id: userId }, { onConflict: "notice_id,user_id", ignoreDuplicates: true });
          const buttons = Array.isArray(notice.data.cta_buttons) ? notice.data.cta_buttons : [];
          return {
            ...toNoticeSummary(notice.data, new Set([input.id])),
            content: notice.data.content,
            buttons: buttons.flatMap((button) => {
              if (!button || typeof button !== "object" || Array.isArray(button)) return [];
              const label = button["label"];
              const url = button["url"];
              return typeof label === "string" && typeof url === "string" && url ? [{ label: label || "Abrir", url }] : [];
            }),
            relayed: (relays.data ?? []).some((row) => row.user_id === userId),
            relayCount: (relays.data ?? []).length,
            comments: comments.data
              .filter((row) => !blocked.has(row.author_id))
              .map((row) => ({
                id: row.id,
                parentId: row.parent_id,
                author: toAuthor(row, admins),
                content: row.content,
                createdAt: iso(row.created_at),
                mine: row.author_id === userId,
              })),
          };
        },
      }),
    ),
  },
});
