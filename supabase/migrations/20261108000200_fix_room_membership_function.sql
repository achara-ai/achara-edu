-- Prevent authenticated users from checking another user's
-- membership in arbitrary study rooms.

CREATE OR REPLACE FUNCTION public.is_room_member(
  _room_id uuid,
  _user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- A user can only check their own membership.
  IF auth.uid() IS NULL OR _user_id IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.study_room_members m
    WHERE m.room_id = _room_id
      AND m.user_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_room_member(uuid, uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_room_member(uuid, uuid)
TO authenticated;