import { createAdminClient } from "./server-supabase";

export const DELETED_NAME = "Conta excluída";

function check(step: string, error: { message: string } | null) {
  if (error) throw new Error(`account deletion failed at ${step}: ${error.message}`);
}

/**
 * Closes a leader's account for good and keeps their history for the coordination without their identity.
 * Posts, comments and Clima de Turma answers stay, signed "Conta excluída"; the profile loses name, photo and
 * class; personal rows (devices, XP, follows, blocks, AI memory) are removed; the sign-in is replaced by an
 * unusable address and banned, which also frees the e-mail. Safe to run again after a failure.
 */
export async function closeAccount(userId: string): Promise<void> {
  const admin = createAdminClient();
  const unsigned = { author_name: DELETED_NAME, author_avatar_url: null };

  check("forum_topics", (await admin.from("forum_topics").update(unsigned).eq("author_id", userId)).error);
  check("forum_replies", (await admin.from("forum_replies").update(unsigned).eq("author_id", userId)).error);
  check("notice_comments", (await admin.from("notice_comments").update(unsigned).eq("author_id", userId)).error);
  check("video_comments", (await admin.from("video_comments").update(unsigned).eq("author_id", userId)).error);
  check("proposals", (await admin.from("proposals").update(unsigned).eq("author_id", userId)).error);
  check("proposal_comments", (await admin.from("proposal_comments").update(unsigned).eq("author_id", userId)).error);
  check(
    "proposal_internal_comments",
    (await admin.from("proposal_internal_comments").update(unsigned).eq("author_id", userId)).error,
  );
  check(
    "proposal_collaborators",
    (await admin.from("proposal_collaborators").update({ user_name: DELETED_NAME, user_avatar_url: null }).eq("user_id", userId))
      .error,
  );
  check("content_reports", (await admin.from("content_reports").update({ author_name: DELETED_NAME }).eq("author_id", userId)).error);
  check(
    "profiles",
    (await admin.from("profiles").update({ full_name: DELETED_NAME, avatar_url: null, class_name: null }).eq("user_id", userId)).error,
  );

  // Rows that only serve the person while they use the platform.
  check("push_subscriptions", (await admin.from("push_subscriptions").delete().eq("user_id", userId)).error);
  check("push_devices", (await admin.from("push_devices").delete().eq("user_id", userId)).error);
  check("user_presence", (await admin.from("user_presence").delete().eq("user_id", userId)).error);
  check("notification_last_read", (await admin.from("notification_last_read").delete().eq("user_id", userId)).error);
  check("ai_messages", (await admin.from("ai_messages").delete().eq("user_id", userId)).error);
  check("ai_conversations", (await admin.from("ai_conversations").delete().eq("user_id", userId)).error);
  check("ai_memories", (await admin.from("ai_memories").delete().eq("user_id", userId)).error);
  check("topic_saves", (await admin.from("topic_saves").delete().eq("user_id", userId)).error);
  check("user_follows", (await admin.from("user_follows").delete().or(`follower_id.eq.${userId},following_id.eq.${userId}`)).error);
  check("user_blocks", (await admin.from("user_blocks").delete().or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`)).error);
  check("xp_events", (await admin.from("xp_events").delete().eq("user_id", userId)).error);
  check("user_xp", (await admin.from("user_xp").delete().eq("user_id", userId)).error);
  check("user_streaks", (await admin.from("user_streaks").delete().eq("user_id", userId)).error);
  check("user_achievements", (await admin.from("user_achievements").delete().eq("user_id", userId)).error);
  check("climate_email_deliveries", (await admin.from("climate_email_deliveries").delete().eq("user_id", userId)).error);

  const avatars = await admin.storage.from("avatars").list(userId);
  if (avatars.data?.length) {
    await admin.storage.from("avatars").remove(avatars.data.map((file) => `${userId}/${file.name}`));
  }

  // Last, so a failure above leaves an account the person can still open to try again.
  const closed = await admin.auth.admin.updateUserById(userId, {
    email: `conta-excluida-${userId}@excluida.invalid`,
    password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
    email_confirm: true,
    user_metadata: {},
    ban_duration: "876000h",
  });
  check("sign-in", closed.error);
}
