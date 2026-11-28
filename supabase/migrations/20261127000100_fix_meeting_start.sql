ALTER TABLE public.study_rooms
ADD COLUMN IF NOT EXISTS starts_at timestamptz;

NOTIFY pgrst, 'reload schema';
