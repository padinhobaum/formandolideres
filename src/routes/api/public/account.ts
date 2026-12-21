import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/portal";
import { adminIds } from "@/lib/portal.server";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "deleteAccount",
        summary: "Closes the caller's own account for good; their history stays without their name.",
        // The word the person confirms with, so a stray call cannot close an account.
        input: z.object({ confirm: z.literal("EXCLUIR") }),
        output: Ok,
        handler: async ({ supabase, userId }) => {
          // The coordination's accounts are managed in the admin panel, never closed from a phone.
          if ((await adminIds(supabase)).has(userId)) throw apiError(403, "Contas da coordenação não podem ser excluídas pelo aplicativo");
          const { closeAccount } = await import("@/lib/account-deletion.server");
          await closeAccount(userId);
          return { ok: true as const };
        },
      }),
    ),
  },
});
