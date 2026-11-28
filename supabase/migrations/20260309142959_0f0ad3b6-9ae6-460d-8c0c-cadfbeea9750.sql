-- Drop all existing RESTRICTIVE policies and recreate as PERMISSIVE

-- focus_sessions
DROP POLICY IF EXISTS "Users can insert own focus_sessions" ON public.focus_sessions;
DROP POLICY IF EXISTS "Users can read own focus_sessions" ON public.focus_sessions;
DROP POLICY IF EXISTS "Users can update own focus_sessions" ON public.focus_sessions;

CREATE POLICY "Users can insert own focus_sessions" ON public.focus_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read own focus_sessions" ON public.focus_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own focus_sessions" ON public.focus_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- focus_goals
DROP POLICY IF EXISTS "Users can insert own focus_goals" ON public.focus_goals;
DROP POLICY IF EXISTS "Users can read own focus_goals" ON public.focus_goals;
DROP POLICY IF EXISTS "Users can update own focus_goals" ON public.focus_goals;

CREATE POLICY "Users can insert own focus_goals" ON public.focus_goals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read own focus_goals" ON public.focus_goals FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own focus_goals" ON public.focus_goals FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- tasks
DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can insert own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can read own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks;

CREATE POLICY "Users can delete own tasks" ON public.tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read own tasks" ON public.tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own tasks" ON public.tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- study_history (also fixes the UPDATE policy role from public to authenticated)
DROP POLICY IF EXISTS "Users can delete own study_history" ON public.study_history;
DROP POLICY IF EXISTS "Users can insert own study_history" ON public.study_history;
DROP POLICY IF EXISTS "Users can read own study_history" ON public.study_history;
DROP POLICY IF EXISTS "Users can update own study_history" ON public.study_history;

CREATE POLICY "Users can delete own study_history" ON public.study_history FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own study_history" ON public.study_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read own study_history" ON public.study_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own study_history" ON public.study_history FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);