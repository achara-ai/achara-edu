REVOKE ALL ON FUNCTION public.join_study_room(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_study_room(TEXT, TEXT) TO authenticated;