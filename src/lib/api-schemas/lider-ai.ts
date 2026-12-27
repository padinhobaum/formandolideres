import { z } from "zod/v4";

export const LiderAiConversationSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  lastMessageAt: z.iso.datetime({ offset: true }),
});

export const LiderAiConversation = z.object({
  id: z.uuid(),
  title: z.string(),
  messages: z.array(z.object({ id: z.uuid(), role: z.enum(["user", "assistant"]), content: z.string() })),
});
