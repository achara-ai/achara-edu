-- Add optional education preferences without rewriting any existing profiles.
alter table public.student_profiles add column if not exists academic_board text;
alter table public.student_profiles add column if not exists academic_subjects text[];
-- Existing row-level policies remain unchanged.
