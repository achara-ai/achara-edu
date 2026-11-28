
-- Study history table
CREATE TABLE public.study_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  study_type TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.study_history ENABLE ROW LEVEL SECURITY;

-- Public read/write (no auth)
CREATE POLICY "Allow public read study_history" ON public.study_history FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert study_history" ON public.study_history FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public delete study_history" ON public.study_history FOR DELETE TO anon, authenticated USING (true);

-- Tasks table
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  time TEXT,
  repeat TEXT DEFAULT 'today',
  completed BOOLEAN NOT NULL DEFAULT false,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read tasks" ON public.tasks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert tasks" ON public.tasks FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update tasks" ON public.tasks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete tasks" ON public.tasks FOR DELETE TO anon, authenticated USING (true);
