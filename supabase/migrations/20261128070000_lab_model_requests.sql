-- Apply once in the Supabase SQL editor. Requests are private to project admins.
create table if not exists public.lab_model_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 subject text not null check (subject in ('Biology','Chemistry','Physics','Computer Science','Circuits')),
 model_name text not null check (char_length(btrim(model_name)) between 1 and 140),
 created_at timestamptz not null default now()
);
alter table public.lab_model_requests enable row level security;
revoke all on table public.lab_model_requests from anon, authenticated;
grant insert (user_id,subject,model_name) on public.lab_model_requests to authenticated;
drop policy if exists "Students submit own model requests" on public.lab_model_requests;
create policy "Students submit own model requests" on public.lab_model_requests for insert to authenticated with check (auth.uid() = user_id);
-- No public SELECT, UPDATE or DELETE. Project admins can see the queue in Table Editor.
-- Rate-limit identical and excessive requests per user at the database layer.
create or replace function public.limit_lab_model_requests() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
 if (select count(*) from public.lab_model_requests where user_id=new.user_id and created_at>now()-interval '24 hours') >= 10 then
  raise exception 'Daily model request limit reached';
 end if;
 return new;
end; $$;
revoke all on function public.limit_lab_model_requests() from public, anon, authenticated;
drop trigger if exists limit_lab_model_requests on public.lab_model_requests;
create trigger limit_lab_model_requests before insert on public.lab_model_requests for each row execute function public.limit_lab_model_requests();
