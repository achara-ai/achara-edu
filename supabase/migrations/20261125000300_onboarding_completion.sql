-- Existing registered users should never be forced back through initial onboarding.
-- Old profiles are assumed to represent completed legacy registrations.
alter table public.student_profiles add column if not exists onboarding_complete boolean;
update public.student_profiles set onboarding_complete = true where onboarding_complete is null;
alter table public.student_profiles alter column onboarding_complete set default false;
