CREATE TABLE public.study_tracks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('upload','link','youtube')),
  url TEXT,
  storage_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_tracks TO authenticated;
GRANT ALL ON public.study_tracks TO service_role;
ALTER TABLE public.study_tracks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own tracks" ON public.study_tracks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.join_study_room(_code TEXT, _display_name TEXT DEFAULT NULL)
RETURNS TABLE (room_id UUID, room_code TEXT, room_name TEXT, host UUID)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.study_rooms;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO r FROM public.study_rooms sr WHERE sr.code = upper(trim(_code)) AND sr.is_active LIMIT 1;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Room not found'; END IF;
  INSERT INTO public.study_room_members (room_id, user_id, display_name)
  VALUES (r.id, auth.uid(), _display_name)
  ON CONFLICT (room_id, user_id) DO UPDATE SET display_name = COALESCE(EXCLUDED.display_name, public.study_room_members.display_name);
  RETURN QUERY SELECT r.id, r.code, r.name, r.host_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.join_study_room(TEXT, TEXT) TO authenticated;

CREATE POLICY "Users read own music" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'study-music' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own music" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'study-music' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own music" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'study-music' AND auth.uid()::text = (storage.foldername(name))[1]);