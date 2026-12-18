-- Extend existing private model-request inbox to the new laboratory subjects.
-- Apply only after the original lab_model_requests migration exists.
begin;
alter table public.lab_model_requests drop constraint if exists lab_model_requests_subject_check;
alter table public.lab_model_requests add constraint lab_model_requests_subject_check check (subject in ('Biology','Chemistry','Physics','Computer Science','Circuits','Geography','Mathematics'));
commit;
