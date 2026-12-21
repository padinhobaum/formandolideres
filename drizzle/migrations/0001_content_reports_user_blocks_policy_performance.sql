DROP POLICY "Users insert own content_reports" ON public.content_reports;
DROP POLICY "Reporters and admins read content_reports" ON public.content_reports;
DROP POLICY "Admins update content_reports" ON public.content_reports;
DROP POLICY "Admins delete content_reports" ON public.content_reports;
CREATE POLICY "Users insert own content_reports" ON public.content_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = (select auth.uid()));
CREATE POLICY "Reporters and admins read content_reports" ON public.content_reports FOR SELECT TO authenticated USING (reporter_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins update content_reports" ON public.content_reports FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete content_reports" ON public.content_reports FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY "Users read own user_blocks" ON public.user_blocks;
DROP POLICY "Users insert own user_blocks" ON public.user_blocks;
DROP POLICY "Users delete own user_blocks" ON public.user_blocks;
CREATE POLICY "Users read own user_blocks" ON public.user_blocks FOR SELECT TO authenticated USING (blocker_id = (select auth.uid()));
CREATE POLICY "Users insert own user_blocks" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = (select auth.uid()));
CREATE POLICY "Users delete own user_blocks" ON public.user_blocks FOR DELETE TO authenticated USING (blocker_id = (select auth.uid()));