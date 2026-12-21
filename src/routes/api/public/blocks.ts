import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/portal";
import { blockedIds } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedUsers",
        output: z.object({ users: z.array(z.object({ id: z.uuid(), name: z.string(), avatarUrl: z.string().nullable() })) }),
        handler: async ({ supabase, userId }) => {
          const ids = [...(await blockedIds(supabase, userId))];
          if (ids.length === 0) return { users: [] };
          const { data, error } = await supabase.from("profiles").select("user_id, full_name, avatar_url").in("user_id", ids);
          if (error) throw error;
          const byId = new Map(data.map((row) => [row.user_id, row]));
          return {
            users: ids.map((id) => ({
              id,
              name: byId.get(id)?.full_name || "Usuário",
              avatarUrl: byId.get(id)?.avatar_url ?? null,
            })),
          };
        },
      }),
      apiPost({
        name: "blockUser",
        input: z.object({ userId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(422, "Não é possível bloquear a própria conta");
          const { error } = await supabase.from("user_blocks").insert({ blocker_id: userId, blocked_id: input.userId });
          if (error && error.code !== "23505") throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
