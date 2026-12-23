import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Rung by the database after a notification is queued. Not called by the phone app or the browser.
const Input = z.object({ dispatch_id: z.string().uuid(), ring_token: z.string().uuid() });

export const Route = createFileRoute("/api/public/push-send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const input = Input.safeParse(await request.json().catch(() => null));
        if (!input.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        try {
          const { sendDispatchStep } = await import("@/lib/push-send.server");
          // The secret saved with the row is checked in the same statement that claims it.
          const result = await sendDispatchStep(input.data.dispatch_id, input.data.ring_token);
          return Response.json(result);
        } catch {
          return Response.json({ error: "Send failed" }, { status: 500 });
        }
      },
    },
  },
});
