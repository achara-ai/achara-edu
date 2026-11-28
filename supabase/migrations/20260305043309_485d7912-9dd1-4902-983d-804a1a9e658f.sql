
-- Add user_id to both tables
ALTER TABLE public.study_history ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.tasks ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Drop old permissive-to-all policies on study_history
DROP POLICY IF EXISTS "Allow public delete study_history" ON public.study_history;
DROP POLICY IF EXISTS "Allow public insert study_history" ON public.study_history;
DROP POLICY IF EXISTS "Allow public read study_history" ON public.study_history;

-- Drop old permissive-to-all policies on tasks
DROP POLICY IF EXISTS "Allow public delete tasks" ON public.tasks;
DROP POLICY IF EXISTS "Allow public insert tasks" ON public.tasks;
DROP POLICY IF EXISTS "Allow public read tasks" ON public.tasks;
DROP POLICY IF EXISTS "Allow public update tasks" ON public.tasks;

-- User-scoped RLS policies for study_history
CREATE POLICY "Users can read own study_history"
  ON public.study_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own study_history"
  ON public.study_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own study_history"
  ON public.study_history FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- User-scoped RLS policies for tasks
CREATE POLICY "Users can read own tasks"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tasks"
  ON public.tasks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks"
  ON public.tasks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own tasks"
  ON public.tasks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
