GRANT DELETE ON public.study_rooms TO authenticated;

DROP POLICY IF EXISTS "Hosts can delete own rooms"
ON public.study_rooms;

CREATE POLICY "Hosts can delete own rooms"
ON public.study_rooms FOR DELETE TO authenticated
USING (host_id = auth.uid());

NOTIFY pgrst, 'reload schema';
