-- Teacher and Student meeting catalogues; no deletion or credential changes.
-- Existing rooms retain their student workspace. The existing mode column is untouched.
BEGIN;
ALTER TABLE public.study_rooms ADD COLUMN IF NOT EXISTS workspace text NOT NULL DEFAULT 'student' CHECK (workspace IN ('student','teacher'));
CREATE INDEX IF NOT EXISTS study_rooms_workspace_active_idx ON public.study_rooms(workspace, is_active, created_at DESC);

CREATE OR REPLACE FUNCTION public.keep_meeting_workspace() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.workspace IS DISTINCT FROM OLD.workspace THEN
    RAISE EXCEPTION 'A meeting cannot change workspaces' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS keep_meeting_workspace ON public.study_rooms;
CREATE TRIGGER keep_meeting_workspace BEFORE UPDATE OF workspace ON public.study_rooms
FOR EACH ROW EXECUTE FUNCTION public.keep_meeting_workspace();

CREATE OR REPLACE FUNCTION public.join_workspace_room(
  _workspace text,
  _code text,
  _display_name text DEFAULT NULL
)
RETURNS TABLE (
  room_id uuid,
  room_code text,
  room_name text,
  host uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.study_rooms%ROWTYPE;
  current_count bigint;
  safe_display_name text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated'
      USING ERRCODE = '28000';
  END IF;

  IF _workspace IS NULL OR _workspace NOT IN ('student', 'teacher') THEN
    RAISE EXCEPTION 'Invalid meeting workspace' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO r
  FROM public.study_rooms sr
  WHERE sr.code = upper(trim(_code))
    AND sr.is_active = true
    AND sr.workspace = _workspace
  LIMIT 1;

  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Room not found or inactive'
      USING ERRCODE = 'P0002';
  END IF;

  -- Serialize joins to this room.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(r.id::text, 0)
  );

  IF NOT EXISTS (SELECT 1 FROM public.study_rooms sr WHERE sr.id = r.id AND sr.is_active AND sr.workspace = _workspace) THEN
    RAISE EXCEPTION 'Room not found or inactive' USING ERRCODE = 'P0002';
  END IF;

  -- Count all other currently active members, including when
  -- the joining user is reconnecting after going inactive.
  SELECT COUNT(*)
  INTO current_count
  FROM public.study_room_members m
  WHERE m.room_id = r.id
    AND m.user_id <> auth.uid()
    AND m.last_seen_at > now() - interval '2 minutes';

  IF current_count >= r.max_participants - 1 THEN
    RAISE EXCEPTION 'Room is full'
      USING ERRCODE = 'P0001';
  END IF;

  safe_display_name :=
    COALESCE(
      NULLIF(left(trim(_display_name), 80), ''),
      CASE WHEN _workspace = 'teacher' THEN 'Participant' ELSE 'Student' END
    );

  INSERT INTO public.study_room_members (
    room_id,
    user_id,
    display_name,
    last_seen_at
  )
  VALUES (
    r.id,
    auth.uid(),
    safe_display_name,
    now()
  )
  ON CONFLICT ON CONSTRAINT study_room_members_room_id_user_id_key DO UPDATE
    SET display_name = EXCLUDED.display_name,
        last_seen_at = now();

  RETURN QUERY
  SELECT r.id, r.code, r.name, r.host_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_workspace_room(text, text, text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.join_workspace_room(text, text, text)
TO authenticated;

CREATE OR REPLACE FUNCTION public.list_workspace_rooms(_workspace text)
RETURNS TABLE (
  id uuid,
  code text,
  name text,
  host_id uuid,
  mode text,
  target_minutes integer,
  live_count bigint,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.code,
    r.name,
    r.host_id,
    r.mode,
    r.target_minutes,
    COUNT(m.id) FILTER (WHERE m.last_seen_at > now() - interval '2 minutes') AS live_count,
    r.created_at
  FROM public.study_rooms r
  LEFT JOIN public.study_room_members m ON m.room_id = r.id
  WHERE auth.uid() IS NOT NULL
    AND r.workspace = _workspace
    AND r.is_active = true
    AND r.visibility = 'public'
  GROUP BY r.id
  ORDER BY live_count DESC, r.created_at DESC
  LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.list_workspace_rooms(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_workspace_rooms(text) TO authenticated;

-- Older clients continue to work for student rooms, but cannot join or list teacher rooms.
CREATE OR REPLACE FUNCTION public.join_study_room(_code text, _display_name text DEFAULT NULL)
RETURNS TABLE (room_id uuid, room_code text, room_name text, host uuid)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.join_workspace_room('student', _code, _display_name);
$$;
REVOKE ALL ON FUNCTION public.join_study_room(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_study_room(text, text) TO authenticated;
CREATE OR REPLACE FUNCTION public.list_live_rooms()
RETURNS TABLE (id uuid, code text, name text, host_id uuid, mode text, target_minutes integer, live_count bigint, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.list_workspace_rooms('student');
$$;
REVOKE ALL ON FUNCTION public.list_live_rooms() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_live_rooms() TO authenticated;
COMMIT;
