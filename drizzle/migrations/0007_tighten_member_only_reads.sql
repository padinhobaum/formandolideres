DROP POLICY IF EXISTS "Authenticated can read reactions" ON public.topic_reactions;
CREATE POLICY "Members can read reactions" ON public.topic_reactions
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Authenticated can read reply_likes" ON public.reply_likes;
CREATE POLICY "Members can read reply_likes" ON public.reply_likes
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Authenticated read user_achievements" ON public.user_achievements;
CREATE POLICY "Members can read user_achievements" ON public.user_achievements
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Users can read all user_xp" ON public.user_xp;
CREATE POLICY "Members can read user_xp" ON public.user_xp
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Authenticated can read edital_config" ON public.edital_config;
CREATE POLICY "Members can read edital_config" ON public.edital_config
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (SELECT auth.uid())));