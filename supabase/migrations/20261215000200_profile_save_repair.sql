-- Idempotent compatibility repair for the existing student profile table.
-- No data deletion and no changes to access policies or grants.
begin;
alter table public.student_profiles
  add column if not exists academic_board text,
  add column if not exists academic_subjects text[],
  add column if not exists avatar_in_meetings boolean not null default false,
  add column if not exists onboarding_complete boolean;
alter table public.student_profiles alter column onboarding_complete set default false;
notify pgrst, 'reload schema';
commit;
