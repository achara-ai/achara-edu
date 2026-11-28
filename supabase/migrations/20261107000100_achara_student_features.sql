-- Āchāra student profile, routine scheduling, and private learning data.
-- Apply only after reviewing the target Supabase project and taking a database backup.

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique,
  phone text,
  phone_verified boolean not null default false,
  education_level text not null default 'Higher Secondary',
  institution text,
  class_name text,
  stream text,
  bio text,
  your_way text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_profiles_username_format check (username is null or username ~ '^[a-z0-9_]{3,24}$')
);
alter table public.student_profiles enable row level security;
drop policy if exists "Users can view own student profile" on public.student_profiles;
create policy "Users can view own student profile" on public.student_profiles for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own student profile" on public.student_profiles;
create policy "Users can insert own student profile" on public.student_profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own student profile" on public.student_profiles;
create policy "Users can update own student profile" on public.student_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.tasks add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.tasks add column if not exists scheduled_date date not null default current_date;
alter table public.tasks add column if not exists recurrence_days integer[] not null default '{}';
alter table public.tasks add column if not exists recurrence_end date;
alter table public.tasks add column if not exists reminder_enabled boolean not null default false;
alter table public.tasks add column if not exists reminder_minutes_before integer not null default 0;
alter table public.tasks add column if not exists updated_at timestamptz not null default now();
create index if not exists tasks_user_date_idx on public.tasks(user_id, scheduled_date);
-- Restrict task access to the owner. Legacy rows without an owner are not exposed to authenticated users.
drop policy if exists "Allow public read tasks" on public.tasks;
drop policy if exists "Allow public insert tasks" on public.tasks;
drop policy if exists "Allow public update tasks" on public.tasks;
drop policy if exists "Allow public delete tasks" on public.tasks;
drop policy if exists "Users manage own tasks" on public.tasks;
drop policy if exists "Users can read own tasks" on public.tasks;
drop policy if exists "Users can insert own tasks" on public.tasks;
drop policy if exists "Users can update own tasks" on public.tasks;
drop policy if exists "Users can delete own tasks" on public.tasks;
create policy "Users read own tasks" on public.tasks for select to authenticated using (auth.uid() = user_id);
create policy "Users create own tasks" on public.tasks for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own tasks" on public.tasks for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own tasks" on public.tasks for delete to authenticated using (auth.uid() = user_id);

-- Keep study history private per account. Existing rows without user_id remain inaccessible until manually assigned.
alter table public.study_history add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.study_history add column if not exists bookmarked boolean not null default false;
alter table public.study_history add column if not exists category text;
drop policy if exists "Allow public read study_history" on public.study_history;
drop policy if exists "Allow public insert study_history" on public.study_history;
drop policy if exists "Allow public delete study_history" on public.study_history;
drop policy if exists "Users manage own study history" on public.study_history;
drop policy if exists "Users can read own study_history" on public.study_history;
drop policy if exists "Users can insert own study_history" on public.study_history;
drop policy if exists "Users can update own study_history" on public.study_history;
drop policy if exists "Users can delete own study_history" on public.study_history;
create policy "Users read own study history" on public.study_history for select to authenticated using (auth.uid() = user_id);
create policy "Users create own study history" on public.study_history for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own study history" on public.study_history for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own study history" on public.study_history for delete to authenticated using (auth.uid() = user_id);

-- Reviews are private: each student can submit and read their own; admin access is granted only via server-side app_metadata role.
alter table public.reviews enable row level security;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'reviews' loop
    execute format('drop policy if exists %I on public.reviews', p.policyname);
  end loop;
end $$;
create policy "Users can view own reviews" on public.reviews for select to authenticated using (auth.uid() = user_id);
create policy "Users can submit own reviews" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
create policy "Admins can view all reviews" on public.reviews for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
-- Admin role must be assigned only through trusted server-side tooling, never user-editable metadata.

create table if not exists public.study_daily_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_date date not null,
  target_minutes integer not null check (target_minutes between 0 and 1440),
  source text not null default 'student' check (source in ('student','ai_suggestion','approved_ai')),
  created_at timestamptz not null default now(),
  unique(user_id, target_date)
);
alter table public.study_daily_targets enable row level security;
drop policy if exists "Users manage own daily targets" on public.study_daily_targets;
create policy "Users manage own daily targets" on public.study_daily_targets for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  unique(user_id, endpoint)
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions" on public.push_subscriptions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Avatar bucket must be created as a private bucket in Supabase Storage before enabling uploads.
-- Storage object policies are intentionally deployment-specific and documented in docs/DEPLOYMENT_SECURITY.md.

alter table public.study_rooms add column if not exists visibility text not null default 'private' check (visibility in ('public','private'));
alter table public.study_rooms add column if not exists meeting_provider text not null default 'livekit';
alter table public.study_rooms add column if not exists max_participants integer not null default 20 check (max_participants between 2 and 1000);
alter table public.study_rooms add column if not exists room_mode text not null default 'interactive' check (room_mode in ('interactive','webinar'));
