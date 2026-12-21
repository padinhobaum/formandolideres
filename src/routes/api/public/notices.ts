import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { NoticeSummary } from "@/lib/api-schemas/portal";
import { NOTICE_COLUMNS, toNoticeSummary } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/notices")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotices",
        output: z.object({ notices: z.array(NoticeSummary) }),
        handler: async ({ supabase, userId }) => {
          const [notices, reads] = await Promise.all([
            supabase
              .from("notices")
              .select(NOTICE_COLUMNS)
              .order("is_pinned", { ascending: false })
              .order("created_at", { ascending: false })
              .order("id")
              .limit(100),
            supabase.from("notice_reads").select("notice_id").eq("user_id", userId),
          ]);
          if (notices.error) throw notices.error;
          const read = new Set((reads.data ?? []).map((row) => row.notice_id));
          return { notices: notices.data.map((row) => toNoticeSummary(row, read)) };
        },
      }),
    ),
  },
});
