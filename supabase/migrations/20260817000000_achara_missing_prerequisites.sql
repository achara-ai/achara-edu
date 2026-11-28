-- Āchāra prerequisites missing from the Supabase migration chain.
-- This migration must run before 20260817131054_*.

-- ---------------------------------------------------------------------------
-- Reviews, roles and music library (previously existed only in Drizzle SQL).
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Students submit own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Students read own reviews, admins read all" ON public.reviews;
CREATE POLICY "Students submit own reviews" ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Students read own reviews, admins read all" ON public.reviews
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
GRANT SELECT, INSERT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;

-- Admin review listing uses trusted app_metadata, never user-editable metadata.
CREATE OR REPLACE FUNCTION public.list_all_reviews()
RETURNS TABLE (
  id uuid, user_id uuid, rating smallint, comment text,
  created_at timestamptz, email text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT r.id, r.user_id, r.rating, r.comment, r.created_at, u.email::text
  FROM public.reviews AS r
  JOIN auth.users AS u ON u.id = r.user_id
  WHERE (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  ORDER BY r.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.list_all_reviews() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_all_reviews() TO authenticated;

CREATE TABLE IF NOT EXISTS public.music_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id text NOT NULL,
  saved boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, track_id)
);
ALTER TABLE public.music_library ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own music library" ON public.music_library;
CREATE POLICY "Users manage own music library" ON public.music_library
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_library TO authenticated;
GRANT ALL ON public.music_library TO service_role;

-- ---------------------------------------------------------------------------
-- Study rooms and members (previously referenced but never created).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.study_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(code) AND length(code) BETWEEN 4 AND 12),
  name text NOT NULL DEFAULT 'Study room',
  host_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  mode text NOT NULL DEFAULT 'focus',
  target_minutes integer NOT NULL DEFAULT 25 CHECK (target_minutes BETWEEN 1 AND 1440),
  started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_room_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Student',
  focus_minutes integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_room_members_room_id_user_id_key UNIQUE (room_id, user_id)
);
CREATE INDEX IF NOT EXISTS study_rooms_active_created_idx
  ON public.study_rooms (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS study_room_members_room_seen_idx
  ON public.study_room_members (room_id, last_seen_at DESC);

ALTER TABLE public.study_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_room_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_room_member(_room_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.study_room_members m
    WHERE m.room_id = _room_id AND m.user_id = _user_id
  );
$$;
REVOKE ALL ON FUNCTION public.is_room_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_room_member(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "Signed-in users can find active rooms" ON public.study_rooms;
DROP POLICY IF EXISTS "Users can create rooms" ON public.study_rooms;
DROP POLICY IF EXISTS "Hosts can update own rooms" ON public.study_rooms;
CREATE POLICY "Signed-in users can find active rooms" ON public.study_rooms
  FOR SELECT TO authenticated USING (is_active = true OR host_id = auth.uid());
CREATE POLICY "Users can create rooms" ON public.study_rooms
  FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "Hosts can update own rooms" ON public.study_rooms
  FOR UPDATE TO authenticated USING (host_id = auth.uid()) WITH CHECK (host_id = auth.uid());

DROP POLICY IF EXISTS "Room members can view room participants" ON public.study_room_members;
DROP POLICY IF EXISTS "Users can join active rooms" ON public.study_room_members;
DROP POLICY IF EXISTS "Users can update own room presence" ON public.study_room_members;
DROP POLICY IF EXISTS "Users can leave own rooms" ON public.study_room_members;
CREATE POLICY "Room members can view room participants" ON public.study_room_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_room_member(room_id, auth.uid())
    OR EXISTS (SELECT 1 FROM public.study_rooms r WHERE r.id = room_id AND r.host_id = auth.uid())
  );
CREATE POLICY "Users can join active rooms" ON public.study_room_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.study_rooms r WHERE r.id = room_id AND r.is_active = true)
  );
CREATE POLICY "Users can update own room presence" ON public.study_room_members
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can leave own rooms" ON public.study_room_members
  FOR DELETE TO authenticated USING (user_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_rooms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_room_members TO authenticated;
GRANT ALL ON public.study_rooms, public.study_room_members TO service_role;

CREATE OR REPLACE FUNCTION public.list_live_rooms()
RETURNS TABLE (
  id uuid, code text, name text, host_id uuid, mode text,
  target_minutes integer, live_count bigint, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT r.id, r.code, r.name, r.host_id, r.mode, r.target_minutes,
         COUNT(m.id) FILTER (WHERE m.last_seen_at > now() - interval '2 minutes') AS live_count,
         r.created_at
  FROM public.study_rooms r
  LEFT JOIN public.study_room_members m ON m.room_id = r.id
  WHERE r.is_active = true
  GROUP BY r.id
  ORDER BY live_count DESC, r.created_at DESC
  LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.list_live_rooms() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_live_rooms() TO authenticated;
