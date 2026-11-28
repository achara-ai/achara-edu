-- Track completion by date, without marking all future recurring occurrences completed.
create table if not exists public.task_completions (
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  on_date date not null,
  completed_at timestamptz not null default now(),
  primary key(task_id,user_id,on_date)
);
alter table public.task_completions enable row level security;
create policy "students read own completions" on public.task_completions for select to authenticated using(auth.uid()=user_id);
create policy "students insert own completions" on public.task_completions for insert to authenticated with check(auth.uid()=user_id and exists(select 1 from public.tasks t where t.id=task_id and t.user_id=auth.uid()));
create policy "students delete own completions" on public.task_completions for delete to authenticated using(auth.uid()=user_id);
