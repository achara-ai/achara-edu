-- Optional scheduled start time; active instant rooms remain unaffected.
alter table public.study_rooms add column if not exists starts_at timestamptz;
create index if not exists study_rooms_starts_at_idx on public.study_rooms(starts_at) where is_active = true;
