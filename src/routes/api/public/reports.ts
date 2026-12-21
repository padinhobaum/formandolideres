import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { excerptOf, Ok, Stamp } from "@/lib/api-schemas/portal";
import { adminIds, iso } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listReports",
        summary: "Open reports, for the coordination only.",
        output: z.object({
          reports: z.array(
            z.object({
              id: z.uuid(),
              // "forum_topic", "forum_reply" or "notice_comment"; newer builds may add kinds.
              kind: z.string(),
              authorName: z.string().nullable(),
              excerpt: z.string().nullable(),
              reason: z.string().nullable(),
              createdAt: Stamp,
            }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          if (!(await adminIds(supabase)).has(userId)) throw apiError(403, "Somente a coordenação");
          const { data, error } = await supabase
            .from("content_reports")
            .select("id, kind, author_name, excerpt, reason, created_at")
            .is("resolved_at", null)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(200);
          if (error) throw error;
          return {
            reports: data.map((row) => ({
              id: row.id,
              kind: row.kind,
              authorName: row.author_name,
              excerpt: row.excerpt,
              reason: row.reason,
              createdAt: iso(row.created_at),
            })),
          };
        },
      }),
      apiPost({
        name: "reportContent",
        input: z.object({
          kind: z.enum(["forum_topic", "forum_reply", "notice_comment"]),
          targetId: z.uuid(),
          reason: z.string().trim().max(500).optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          // The author and a preview are read here, never taken from the phone.
          const target =
            input.kind === "forum_topic"
              ? await supabase.from("forum_topics").select("author_id, author_name, content").eq("id", input.targetId).maybeSingle()
              : input.kind === "forum_reply"
                ? await supabase.from("forum_replies").select("author_id, author_name, content").eq("id", input.targetId).maybeSingle()
                : await supabase.from("notice_comments").select("author_id, author_name, content").eq("id", input.targetId).maybeSingle();
          if (target.error) throw target.error;
          if (!target.data) throw apiError(404, "Publicação não encontrada");
          const { error } = await supabase.from("content_reports").insert({
            reporter_id: userId,
            kind: input.kind,
            target_id: input.targetId,
            author_id: target.data.author_id,
            author_name: target.data.author_name,
            excerpt: excerptOf(target.data.content, 300),
            reason: input.reason || null,
          });
          // Reporting the same thing twice is not an error for the person.
          if (error && error.code !== "23505") throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
