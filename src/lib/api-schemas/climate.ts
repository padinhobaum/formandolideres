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

// What the coordination sees: every class's answers for one week.
const ClimateClassAnswer = z.object({
  id: z.uuid(),
  author: z.string(),
  moodScore: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const ClimateResults = z.object({
  weekStart: z.iso.date(),
  // The week that is open for answers now; the phone does not page past it.
  currentWeekStart: z.iso.date(),
  total: z.number().int(),
  average: z.number().nullable(),
  previousAverage: z.number().nullable(),
  distribution: z.array(z.object({ score: z.number().int(), count: z.number().int() })),
  alerts: z.number().int(),
  insights: z.array(z.string()),
  classes: z.array(
    z.object({
      name: z.string(),
      count: z.number().int(),
      average: z.number(),
      delta: z.number().nullable(),
      responses: z.array(ClimateClassAnswer),
    }),
  ),
});

export const ClimateWeek = z.object({ weekStart: z.iso.date().optional() });

export const ClimateWrittenSummary = z.object({
  // null when no leader wrote a comment in the week.
  summary: z
    .object({
      resumo: z.string(),
      temas: z.array(z.string()),
      pontosAtencao: z.array(z.string()),
      acoes: z.array(z.string()),
    })
    .nullable(),
});
