GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations, public.ai_messages TO authenticated;
GRANT ALL ON public.ai_conversations, public.ai_messages TO service_role;
CREATE INDEX IF NOT EXISTS ai_conversations_user_recent_idx ON public.ai_conversations (user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS ai_messages_conversation_idx ON public.ai_messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS ai_messages_user_idx ON public.ai_messages (user_id);