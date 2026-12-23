ALTER TABLE public.push_dispatches
  ADD COLUMN ring_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN cursor text;

REVOKE SELECT ON public.push_dispatches FROM authenticated;
GRANT SELECT (id, kind, ref_id, title, body, path, audience, target_user_ids, created_by, status, devices_sent, devices_failed, result, created_at, sent_at)
  ON public.push_dispatches TO authenticated;

CREATE OR REPLACE FUNCTION public.ring_push_sender()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://project--beae6aee-b98b-4430-b735-ac6f3144871e.lovable.app/api/public/push-send',
      headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('dispatch_id', NEW.id, 'ring_token', NEW.ring_token),
      timeout_milliseconds := 30000
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'ring_push_sender: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.ring_push_sender() FROM PUBLIC, anon, authenticated;

-- A long list is sent in steps: the sender saves where it stopped and the database rings it again.
CREATE TRIGGER push_dispatches_ring_next AFTER UPDATE OF cursor ON public.push_dispatches
  FOR EACH ROW WHEN (NEW.status = 'pending' AND NEW.cursor IS DISTINCT FROM OLD.cursor)
  EXECUTE FUNCTION public.ring_push_sender();