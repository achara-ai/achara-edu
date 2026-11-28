-- Live presence for study rooms: members heartbeat + live room listing
ALTER TABLE public.study_room_members
  ADD COLUMN last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX study_room_members_room_seen_idx
  ON public.study_room_members (room_id, last_seen_at);

-- Rejoin refreshes presence as well as the display name
CREATE OR REPLACE FUNCTION public.join_study_room(_code TEXT, _display_name TEXT DEFAULT NULL)
RETURNS TABLE (room_id UUID, room_code TEXT, room_name TEXT, host UUID)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE r public.study_rooms;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO r FROM public.study_rooms sr WHERE sr.code = upper(trim(_code)) AND sr.is_active LIMIT 1;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Room not found'; END IF;
  INSERT INTO public.study_room_members (room_id, user_id, display_name)
  VALUES (r.id, auth.uid(), _display_name)
  ON CONFLICT (room_id, user_id) DO UPDATE
    SET display_name = COALESCE(EXCLUDED.display_name, public.study_room_members.display_name),
        last_seen_at = now();
  RETURN QUERY SELECT r.id, r.code, r.name, r.host_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.join_study_room(TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.join_study_room(TEXT, TEXT) FROM anon;

-- Public directory of active rooms with how many students are live in each
CREATE OR REPLACE FUNCTION public.list_live_rooms()
RETURNS TABLE (id UUID, code TEXT, name TEXT, host_id UUID, mode TEXT, target_minutes INTEGER, live_count BIGINT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sr.id, sr.code, sr.name, sr.host_id, sr.mode, sr.target_minutes,
         COUNT(m.id) FILTER (WHERE m.last_seen_at > now() - interval '2 minutes') AS live_count,
         sr.created_at
  FROM public.study_rooms sr
  LEFT JOIN public.study_room_members m ON m.room_id = sr.id
  WHERE sr.is_active
  GROUP BY sr.id
  ORDER BY live_count DESC, sr.created_at DESC
  LIMIT 50;
$$;
GRANT EXECUTE ON FUNCTION public.list_live_rooms() TO authenticated;
REVOKE ALL ON FUNCTION public.list_live_rooms() FROM anon;