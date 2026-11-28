ALTER FUNCTION public.join_study_room(TEXT, TEXT) SECURITY INVOKER;
DROP POLICY IF EXISTS "Signed-in users can find active rooms" ON public.study_rooms;
CREATE POLICY "Signed-in users can find active rooms" ON public.study_rooms FOR SELECT TO authenticated USING (is_active = true);