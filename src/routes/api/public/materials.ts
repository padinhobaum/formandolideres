import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Stamp } from "@/lib/api-schemas/portal";
import { iso } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/materials")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMaterials",
        output: z.object({
          materials: z.array(
            z.object({ id: z.uuid(), title: z.string(), category: z.string(), url: z.string().nullable(), createdAt: Stamp }),
          ),
        }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("materials")
            .select("id, title, category, file_url, created_at")
            .order("created_at", { ascending: false })
            .order("id")
            .limit(300);
          if (error) throw error;
          const materials = await Promise.all(
            data.map(async (row) => {
              let url: string | null = /^https?:\/\//.test(row.file_url) ? row.file_url : null;
              if (!url && row.file_url) {
                // A file kept in the private materials store: a link that works for one hour.
                const signed = await supabase.storage.from("materials").createSignedUrl(row.file_url, 3600);
                url = signed.data?.signedUrl ?? null;
              }
              return { id: row.id, title: row.title, category: row.category || "Geral", url, createdAt: iso(row.created_at) };
            }),
          );
          return { materials };
        },
      }),
    ),
  },
});
