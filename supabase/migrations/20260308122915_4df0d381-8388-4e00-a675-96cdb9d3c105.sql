CREATE TABLE public.focus_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  focus_duration INTEGER NOT NULL,
  break_duration INTEGER NOT NULL,
  cycles_target INTEGER NOT NULL,
  cycles_completed INTEGER NOT NULL DEFAULT 0,
  preset_name TEXT,
  beats_preset TEXT,
  ambient_sound TEXT,
  lofi_used BOOLEAN DEFAULT false,
  completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own focus_sessions"
  ON public.focus_sessions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own focus_sessions"
  ON public.focus_sessions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own focus_sessions"
  ON public.focus_sessions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);