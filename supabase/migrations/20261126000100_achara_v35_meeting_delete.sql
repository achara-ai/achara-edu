-- Only the creator may delete a meeting. Child memberships cascade.
drop policy if exists "Hosts can delete own rooms" on public.study_rooms;
create policy "Hosts can delete own rooms" on public.study_rooms for delete to authenticated using (host_id = auth.uid());
