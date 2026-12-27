import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { conversationTitle } from "@/lib/lider-ai-history";

type Client = SupabaseClient<Database>;

/** Tells whether the caller owns this conversation (row-level security hides everyone else's). */
export async function conversationExists(supabase: Client, id: string): Promise<boolean> {
  const { data, error } = await supabase.from("ai_conversations").select("id").eq("id", id).maybeSingle();
  if (error) throw error;
  return data !== null;
}

/**
 * Stores one question and its answer, opening a conversation named after the question when `conversationId` is
 * null. Returns the conversation's id, or null when storing failed: the answer still reaches the person.
 */
export async function saveExchange(
  supabase: Client,
  userId: string,
  conversationId: string | null,
  question: string,
  reply: string,
): Promise<string | null> {
  let id = conversationId;
  const now = Date.now();
  if (!id) {
    const { data, error } = await supabase
      .from("ai_conversations")
      .insert({ user_id: userId, title: conversationTitle(question) })
      .select("id")
      .single();
    if (error) {
      console.error("lider-ai history: conversation not created", error.code);
      return null;
    }
    id = data.id;
  }
  // One millisecond apart, so the question always sorts before its answer.
  const { error: messagesError } = await supabase.from("ai_messages").insert([
    { conversation_id: id, user_id: userId, role: "user", content: question, created_at: new Date(now).toISOString() },
    { conversation_id: id, user_id: userId, role: "assistant", content: reply, created_at: new Date(now + 1).toISOString() },
  ]);
  if (messagesError) {
    console.error("lider-ai history: messages not stored", messagesError.code);
    return conversationId;
  }
  const { error: touchError } = await supabase
    .from("ai_conversations")
    .update({ last_message_at: new Date(now + 1).toISOString() })
    .eq("id", id);
  if (touchError) console.error("lider-ai history: conversation not touched", touchError.code);
  return id;
}
