-- Members = accounts with an assigned role (users can read their own user_roles rows).

DROP POLICY "Profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Members can read profiles" ON public.profiles FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read forum_topics" ON public.forum_topics;
CREATE POLICY "Members can read forum_topics" ON public.forum_topics FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read forum_replies" ON public.forum_replies;
CREATE POLICY "Members can read forum_replies" ON public.forum_replies FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read poll_votes" ON public.poll_votes;
CREATE POLICY "Members can read poll_votes" ON public.poll_votes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated read video_comments" ON public.video_comments;
CREATE POLICY "Members can read video_comments" ON public.video_comments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read presence" ON public.user_presence;
CREATE POLICY "Members can read presence" ON public.user_presence FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

DROP POLICY "Authenticated can read collaborators" ON public.proposal_collaborators;
CREATE POLICY "Members can read collaborators" ON public.proposal_collaborators FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid())));

-- Tied to the visibility of the parent notice
DROP POLICY "Authenticated can read notice_comments" ON public.notice_comments;
CREATE POLICY "Read comments of visible notices" ON public.notice_comments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.notices n WHERE n.id = notice_comments.notice_id));

DROP POLICY "Authenticated can read notice_relays" ON public.notice_relays;
CREATE POLICY "Read relays of visible notices" ON public.notice_relays FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.notices n WHERE n.id = notice_relays.notice_id));

-- Tied to the visibility of the parent proposal
DROP POLICY "Authenticated can read proposal_comments" ON public.proposal_comments;
CREATE POLICY "Read comments of visible proposals" ON public.proposal_comments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.proposals p WHERE p.id = proposal_comments.proposal_id));

DROP POLICY "Authenticated can read proposal_history" ON public.proposal_history;
CREATE POLICY "Read history of visible proposals" ON public.proposal_history FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.proposals p WHERE p.id = proposal_history.proposal_id));

DROP POLICY "Authenticated can read direction feedback" ON public.proposal_direction_feedback;
CREATE POLICY "Read feedback of visible proposals" ON public.proposal_direction_feedback FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.proposals p WHERE p.id = proposal_direction_feedback.proposal_id));

-- Own rows, plus the coordination where it needs them
DROP POLICY "Authenticated can read votes" ON public.proposal_votes;
CREATE POLICY "Users read own votes, admins all" ON public.proposal_votes FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY "Authenticated can read follows" ON public.user_follows;
CREATE POLICY "Users read own follows" ON public.user_follows FOR SELECT TO authenticated
USING (follower_id = (select auth.uid()) OR following_id = (select auth.uid()));

-- "Users read own streak" already covers each person's own row
DROP POLICY "Authenticated read streaks" ON public.user_streaks;

DROP POLICY "Authenticated can read survey_leaders" ON public.survey_leaders;
CREATE POLICY "Leaders read own assignments, admins all" ON public.survey_leaders FOR SELECT TO authenticated
USING (leader_user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY "Authenticated can read surveys" ON public.surveys;
CREATE POLICY "Read active, assigned or all for admins" ON public.surveys FOR SELECT TO authenticated
USING (
  is_active = true
  OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  OR EXISTS (SELECT 1 FROM public.survey_leaders sl WHERE sl.survey_id = surveys.id AND sl.leader_user_id = (select auth.uid()))
);