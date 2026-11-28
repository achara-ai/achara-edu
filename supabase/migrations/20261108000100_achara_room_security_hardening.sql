-- Āchāra study-room privacy and membership hardening.
-- Apply AFTER 20261107000100_achara_student_features.sql.
-- Private rooms are discoverable only by their host/members; an invite code
-- permits joining through join_study_room(). Public rooms appear in the directory.

-- 1) Replace the broad active-room read policy.
DROP POLICY IF EXISTS "Signed-in users can find active rooms" ON public.study_rooms;
DROP POLICY IF EXISTS "Users can view public rooms or rooms they belong to" ON public.study_rooms;
CREATE POLICY "Users can view public rooms or rooms they belong to"
  ON public.study_rooms
  FOR SELECT TO authenticated
  USING (
    (is_active = true AND visibility = 'public')
    OR host_id = auth.uid()
    OR public.is_room_member(id, auth.uid())
  );

-- 2) Direct member inserts are only for the host creating their own room.
-- Guests must use the invite-code RPC below, which validates the code.
DROP POLICY IF EXISTS "Users can join active rooms" ON public.study_room_members;
DROP POLICY IF EXISTS "Room hosts can add themselves as members" ON public.study_room_members;
CREATE POLICY "Room hosts can add themselves as members"
  ON public.study_room_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.study_rooms r
      WHERE r.id = room_id AND r.host_id = auth.uid() AND r.is_active = true
    )
  );

-- The frontend heartbeat only needs to update last_seen_at. Column-level
-- privileges prevent a member from moving their membership to another room.
REVOKE UPDATE ON public.study_room_members FROM authenticated;
GRANT UPDATE (last_seen_at) ON public.study_room_members TO authenticated;

-- 3) Invite-code joining: SECURITY DEFINER is intentional so an authenticated
-- guest can join a private room without being able to SELECT it first.
CREATE OR REPLACE FUNCTION public.join_study_room(_code text, _display_name text DEFAULT NULL)
RETURNS TABLE (room_id uuid, room_code text, room_name text, host uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.study_rooms%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO r
  FROM public.study_rooms sr
  WHERE sr.code = upper(trim(_code))
    AND sr.is_active = true
  LIMIT 1;

  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Room not found or inactive' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.study_room_members (room_id, user_id, display_name, last_seen_at)
  VALUES (
    r.id,
    auth.uid(),
    COALESCE(NULLIF(trim(_display_name), ''), 'Student'),
    now()
  )
  ON CONFLICT (room_id, user_id) DO UPDATE
    SET display_name = COALESCE(NULLIF(trim(_display_name), ''), public.study_room_members.display_name),
        last_seen_at = now();

  RETURN QUERY SELECT r.id, r.code, r.name, r.host_id;
END;
$$;
REVOKE ALL ON FUNCTION public.join_study_room(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_study_room(text, text) TO authenticated;

-- 4) The live directory must never return private rooms.
CREATE OR REPLACE FUNCTION public.list_live_rooms()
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
  WHERE r.is_active = true
    AND r.visibility = 'public'
  GROUP BY r.id
  ORDER BY live_count DESC, r.created_at DESC
  LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.list_live_rooms() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_live_rooms() TO authenticated;
