import { z } from "zod/v4";

export const ClimateResponse = z.object({
  id: z.uuid(),
  weekStart: z.iso.date(),
  moodScore: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const ClimateOverview = z.object({
  weekStart: z.iso.date(),
  // Why the caller cannot answer this week, or null when they can (or already did).
  blocked: z.enum(["admin", "no_class"]).nullable(),
  current: ClimateResponse.nullable(),
  history: z.array(ClimateResponse),
});

export const ClimateSubmission = z.object({
  moodScore: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

export const Me = z.object({
  userId: z.uuid(),
  fullName: z.string(),
  className: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  isAdmin: z.boolean(),
  hasReleasedResults: z.boolean(),
});
