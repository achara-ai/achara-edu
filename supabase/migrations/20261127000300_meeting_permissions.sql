
CREATE TABLE IF NOT EXISTS public.meeting_permissions (
  room_id uuid PRIMARY KEY REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  screen_mode text NOT NULL DEFAULT 'host'
    CHECK(screen_mode IN ('host','everyone','approval')),
  whiteboard_enabled boolean NOT NULL DEFAULT true,
  epoch uuid NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS public.meeting_share_requests (
  room_id uuid NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  epoch uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','approved','denied')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(room_id,user_id)
);

ALTER TABLE public.meeting_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_share_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.meeting_permissions
FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.meeting_share_requests
FROM PUBLIC,anon,authenticated;

GRANT ALL ON public.meeting_permissions,
public.meeting_share_requests TO service_role;

ALTER TABLE public.student_profiles
ADD COLUMN IF NOT EXISTS avatar_in_meetings
boolean NOT NULL DEFAULT false;

NOTIFY pgrst,'reload schema';
