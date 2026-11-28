
-- Enforce study-room capacity when joining through an invite code.
-- A transaction-level advisory lock prevents simultaneous joins
-- from exceeding the configured participant limit.

CREATE OR REPLACE FUNCTION public.join_study_room(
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

  SELECT *
  INTO r
  FROM public.study_rooms sr
  WHERE sr.code = upper(trim(_code))
    AND sr.is_active = true
  LIMIT 1;

  IF r.id IS NULL THEN
    RAISE EXCEPTION 'Room not found or inactive'
      USING ERRCODE = 'P0002';
  END IF;

  -- Serialize joins to this room.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(r.id::text, 0)
  );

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
      'Student'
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
  ON CONFLICT (room_id, user_id) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        last_seen_at = now();

  RETURN QUERY
  SELECT r.id, r.code, r.name, r.host_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_study_room(text, text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.join_study_room(text, text)
TO authenticated;
