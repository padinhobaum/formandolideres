import { z } from "zod/v4";

// Shapes the phone app reads from the portal's sections. Installed builds depend on them: add fields, never rename.
export const Stamp = z.iso.datetime({ offset: true });
export const Ok = z.object({ ok: z.literal(true) });
export const IdInput = z.object({ id: z.uuid() });

export const Author = z.object({
  id: z.uuid().nullable(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  isAdmin: z.boolean(),
});

export const NoticeSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  excerpt: z.string(),
  imageUrl: z.string().nullable(),
  authorName: z.string(),
  isPinned: z.boolean(),
  isArticle: z.boolean(),
  requiresRelay: z.boolean(),
  read: z.boolean(),
  createdAt: Stamp,
});

export const Comment = z.object({
  id: z.uuid(),
  parentId: z.uuid().nullable(),
  author: Author,
  content: z.string(),
  createdAt: Stamp,
  mine: z.boolean(),
});

export const NoticeDetail = NoticeSummary.extend({
  content: z.string(),
  buttons: z.array(z.object({ label: z.string(), url: z.string() })),
  relayed: z.boolean(),
  relayCount: z.number().int(),
  comments: z.array(Comment),
});

export const ForumCategory = z.object({ id: z.uuid(), name: z.string(), color: z.string().nullable() });

export const TopicSummary = z.object({
  id: z.uuid(),
  title: z.string(),
  excerpt: z.string(),
  imageUrl: z.string().nullable(),
  author: Author,
  categoryId: z.uuid().nullable(),
  isPinned: z.boolean(),
  replyCount: z.number().int(),
  createdAt: Stamp,
  mine: z.boolean(),
});

export const Reply = Comment.extend({
  imageUrl: z.string().nullable(),
  likeCount: z.number().int(),
  liked: z.boolean(),
});

export const PollOption = z.object({ id: z.uuid(), label: z.string(), votes: z.number().int(), voted: z.boolean() });

export const TopicDetail = TopicSummary.extend({
  content: z.string(),
  poll: z.array(PollOption),
  replies: z.array(Reply),
});

export const Lesson = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  videoUrl: z.string(),
  thumbnailUrl: z.string().nullable(),
  durationSeconds: z.number().int().nullable(),
  xpReward: z.number().int(),
  extraMaterialUrl: z.string().nullable(),
  completed: z.boolean(),
});

export const Playlist = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  coverUrl: z.string().nullable(),
  lessons: z.array(Lesson),
});

export const SurveyResult = z.object({
  id: z.uuid(),
  title: z.string(),
  bimester: z.number().int().nullable(),
  responses: z.number().int(),
  avgGeneral: z.number(),
  avgCommunication: z.number(),
  pctEnvironment: z.number(),
  pctInformed: z.number(),
  pctSpace: z.number(),
  comments: z.array(z.string()),
});

/** A plain-text preview of a notice or post: markdown marks and line breaks removed, cut at a word. */
export function excerptOf(text: string | null | undefined, max = 160): string {
  const plain = (text ?? "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/[*_#>`]/g, "").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[.,;:!?]+$/, "")}…`;
}

/** Survey averages as the website's results page computes them. */
export function summarize(rows: { score_general: number; score_communication: number; contributes_environment: boolean; keeps_informed: boolean; opens_space: boolean; comments: string | null }[]) {
  const n = rows.length;
  const avg = (pick: (row: (typeof rows)[number]) => number) => (n ? Math.round((rows.reduce((sum, row) => sum + pick(row), 0) / n) * 10) / 10 : 0);
  const pct = (pick: (row: (typeof rows)[number]) => boolean) => (n ? Math.round((rows.filter(pick).length / n) * 100) : 0);
  return {
    responses: n,
    avgGeneral: avg((row) => row.score_general),
    avgCommunication: avg((row) => row.score_communication),
    pctEnvironment: pct((row) => row.contributes_environment),
    pctInformed: pct((row) => row.keeps_informed),
    pctSpace: pct((row) => row.opens_space),
    comments: rows.map((row) => row.comments?.trim() ?? "").filter(Boolean),
  };
}

/** A banner's highlight color as #rrggbb; anything else falls back to the portal's blue. */
export function bannerColor(value: string | null | undefined): string {
  const color = value?.trim().toLowerCase() ?? "";
  return /^#[0-9a-f]{6}$/.test(color) ? color : "#004f82";
}
