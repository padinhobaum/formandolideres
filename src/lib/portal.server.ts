import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { excerptOf } from "./api-schemas/portal";

type Db = SupabaseClient<Database>;

export const iso = (value: string) => new Date(value).toISOString();

/** Ids of the coordination's accounts, for the "Coordenação" mark beside a name. */
export async function adminIds(supabase: Db): Promise<Set<string>> {
  const { data } = await supabase.rpc("get_admin_user_ids");
  return new Set((data ?? []) as string[]);
}

/** Ids of the people the caller blocked: their posts and comments are left out of everything the caller reads. */
export async function blockedIds(supabase: Db, userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId);
  if (error) throw error;
  return new Set(data.map((row) => row.blocked_id));
}

export async function callerProfile(supabase: Db, userId: string) {
  const [profile, admins] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url").eq("user_id", userId).maybeSingle(),
    adminIds(supabase),
  ]);
  if (profile.error) throw profile.error;
  return {
    name: profile.data?.full_name || "Líder",
    avatarUrl: profile.data?.avatar_url ?? null,
    isAdmin: admins.has(userId),
  };
}

export function toAuthor(
  row: { author_id: string | null; author_name: string | null; author_avatar_url: string | null },
  admins: Set<string>,
) {
  return {
    id: row.author_id,
    name: row.author_name || "Líder",
    avatarUrl: row.author_avatar_url,
    isAdmin: row.author_id ? admins.has(row.author_id) : false,
  };
}

/** XP for taking part, as the website awards it; the coordination earns none, and a failure never blocks the post. */
export async function awardXp(supabase: Db, userId: string, isAdmin: boolean, action: string, reference: string, amount: number) {
  if (isAdmin) return;
  await supabase.rpc("award_xp", { _user_id: userId, _action: action, _reference_id: reference, _xp_amount: amount });
}

export const NOTICE_COLUMNS = "id, title, content, image_url, author_name, is_pinned, category, requires_relay, created_at";

export type NoticeRow = {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  author_name: string;
  is_pinned: boolean;
  category: string;
  requires_relay: boolean;
  created_at: string;
};

export const toNoticeSummary = (row: NoticeRow, read: Set<string>) => ({
  id: row.id,
  title: row.title,
  excerpt: excerptOf(row.content),
  imageUrl: row.image_url,
  authorName: row.author_name || "Formando Líderes",
  isPinned: row.is_pinned,
  isArticle: row.category === "article",
  requiresRelay: row.requires_relay,
  read: read.has(row.id),
  createdAt: iso(row.created_at),
});


export const TOPIC_COLUMNS =
  "id, title, content, image_url, author_id, author_name, author_avatar_url, category_id, is_pinned, is_poll, created_at";

export type TopicRow = {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  author_id: string;
  author_name: string;
  author_avatar_url: string | null;
  category_id: string | null;
  is_pinned: boolean;
  is_poll: boolean;
  created_at: string;
};

export const toTopicSummary = (row: TopicRow, admins: Set<string>, userId: string, replyCount: number) => ({
  id: row.id,
  title: row.title,
  excerpt: excerptOf(row.content),
  imageUrl: row.image_url,
  author: toAuthor(row, admins),
  categoryId: row.category_id,
  isPinned: row.is_pinned,
  replyCount,
  createdAt: iso(row.created_at),
  mine: row.author_id === userId,
});
