CREATE OR REPLACE FUNCTION public.join_study_room(_code text, _display_name text DEFAULT NULL::text)
RETURNS TABLE(room_id uuid, room_code text, room_name text, host uuid)
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE r public.study_rooms;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT sr.* INTO r
  FROM public.study_rooms AS sr
  WHERE sr.code = upper(trim(_code)) AND sr.is_active
  LIMIT 1;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Room not found'; END IF;
  INSERT INTO public.study_room_members AS existing_member (room_id, user_id, display_name)
  VALUES (r.id, auth.uid(), _display_name)
  ON CONFLICT ON CONSTRAINT study_room_members_room_id_user_id_key DO UPDATE
    SET display_name = COALESCE(EXCLUDED.display_name, existing_member.display_name),
        last_seen_at = now();
  RETURN QUERY SELECT r.id, r.code, r.name, r.host_id;
END;
$function$;