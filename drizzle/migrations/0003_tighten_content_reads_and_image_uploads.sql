DROP POLICY "Authenticated read video_playlists" ON public.video_playlists;
CREATE POLICY "Members read published video_playlists" ON public.video_playlists FOR SELECT TO authenticated
USING (is_published = true AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read banners" ON public.banners;
CREATE POLICY "Members read started banners, admins all" ON public.banners FOR SELECT TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  OR (starts_at <= now() AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())))
);

DROP POLICY "Authenticated can read live_streams" ON public.live_streams;
CREATE POLICY "Members can read live_streams" ON public.live_streams FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can upload forum images" ON storage.objects;
CREATE POLICY "Users upload forum images to own folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'forum_images' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY "Authenticated users can upload proposal images" ON storage.objects;
CREATE POLICY "Users upload proposal images to own folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'proposal_images' AND (storage.foldername(name))[1] = (select auth.uid())::text);