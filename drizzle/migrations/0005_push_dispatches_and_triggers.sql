CREATE TABLE public.push_dispatches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('notice','article','video','live','forum','manual')),
  ref_id text,
  dedupe_key text UNIQUE,
  title text NOT NULL,
  body text NOT NULL,
  path text,
  audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all','leaders','admins','users')),
  target_user_ids uuid[],
  exclude_user_id uuid,
  created_by uuid,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
  devices_sent integer NOT NULL DEFAULT 0,
  devices_failed integer NOT NULL DEFAULT 0,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX push_dispatches_created_at_idx ON public.push_dispatches (created_at DESC);

GRANT SELECT ON public.push_dispatches TO authenticated;
GRANT ALL ON public.push_dispatches TO service_role;
ALTER TABLE public.push_dispatches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read push dispatches" ON public.push_dispatches
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- Rings the sender once the row is committed; the sender claims the row, so a repeated call sends nothing twice.
CREATE OR REPLACE FUNCTION public.ring_push_sender()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://pxomjhnxdpllcmrzdfef.supabase.co/functions/v1/send-push',
      headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('dispatch_id', NEW.id)
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'ring_push_sender: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.ring_push_sender() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER push_dispatches_ring AFTER INSERT ON public.push_dispatches
  FOR EACH ROW EXECUTE FUNCTION public.ring_push_sender();

CREATE OR REPLACE FUNCTION public.queue_notice_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _targeted boolean := COALESCE(array_length(NEW.target_user_ids, 1), 0) > 0;
  _article boolean := NEW.category = 'article';
BEGIN
  BEGIN
    INSERT INTO public.push_dispatches (kind, ref_id, dedupe_key, title, body, audience, target_user_ids, exclude_user_id, created_by)
    VALUES (
      CASE WHEN _article THEN 'article' ELSE 'notice' END,
      NEW.id::text, 'notice:' || NEW.id::text,
      CASE WHEN _article THEN 'Novo artigo' ELSE 'Novo aviso' END,
      left(NEW.title, 180),
      CASE WHEN _targeted THEN 'users' ELSE 'all' END,
      CASE WHEN _targeted THEN NEW.target_user_ids ELSE NULL END,
      NEW.author_id, NEW.author_id
    ) ON CONFLICT (dedupe_key) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'queue_notice_push: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_notice_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notices_queue_push AFTER INSERT ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.queue_notice_push();

CREATE OR REPLACE FUNCTION public.queue_video_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    IF NEW.playlist_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.video_playlists p WHERE p.id = NEW.playlist_id AND p.is_published
    ) THEN
      INSERT INTO public.push_dispatches (kind, ref_id, dedupe_key, title, body, exclude_user_id, created_by)
      VALUES ('video', NEW.id::text, 'video:' || NEW.id::text, 'Nova videoaula', left(NEW.title, 180), NEW.created_by, NEW.created_by)
      ON CONFLICT (dedupe_key) DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'queue_video_push: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_video_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER video_lessons_queue_push AFTER INSERT ON public.video_lessons
  FOR EACH ROW EXECUTE FUNCTION public.queue_video_push();

CREATE OR REPLACE FUNCTION public.queue_live_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    IF NEW.is_active AND (TG_OP = 'INSERT' OR NOT OLD.is_active) THEN
      INSERT INTO public.push_dispatches (kind, ref_id, dedupe_key, title, body, exclude_user_id, created_by)
      VALUES ('live', NEW.id::text, 'live:' || NEW.id::text || ':' || floor(extract(epoch FROM now()))::text,
              'Estamos ao vivo', left(NEW.title, 180), NEW.created_by, NEW.created_by)
      ON CONFLICT (dedupe_key) DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'queue_live_push: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_live_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER live_streams_queue_push AFTER INSERT OR UPDATE OF is_active ON public.live_streams
  FOR EACH ROW EXECUTE FUNCTION public.queue_live_push();

CREATE OR REPLACE FUNCTION public.queue_forum_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    INSERT INTO public.push_dispatches (kind, ref_id, dedupe_key, title, body, exclude_user_id, created_by)
    VALUES ('forum', NEW.id::text, 'forum:' || NEW.id::text, 'Novo tópico no Fórum', left(NEW.title, 180), NEW.author_id, NEW.author_id)
    ON CONFLICT (dedupe_key) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'queue_forum_push: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_forum_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER forum_topics_queue_push AFTER INSERT ON public.forum_topics
  FOR EACH ROW EXECUTE FUNCTION public.queue_forum_push();