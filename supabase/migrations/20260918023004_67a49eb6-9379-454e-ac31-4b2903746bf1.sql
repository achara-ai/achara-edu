ALTER TABLE public.focus_goals ADD COLUMN IF NOT EXISTS weekly_target_minutes INTEGER NOT NULL DEFAULT 600;

COMMENT ON COLUMN public.focus_goals.weekly_target_minutes IS 'The study-minute target for the week represented by this goal row.';