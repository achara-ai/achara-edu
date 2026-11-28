-- V3.4 push subscriptions and idempotent server-side deliveries.
create table if not exists public.push_subscriptions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null, p256dh text not null, auth text not null,
 created_at timestamptz not null default now(), unique(user_id,endpoint)
);
alter table public.push_subscriptions enable row level security;
create policy "student owns push subscriptions" on public.push_subscriptions
 for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create table if not exists public.notification_deliveries (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 task_id uuid not null, scheduled_for timestamptz not null, kind text not null,
 sent_at timestamptz not null default now(), unique(user_id,task_id,scheduled_for,kind)
);
alter table public.notification_deliveries enable row level security;
-- only service role writes delivery audit; users can read their own log
create policy "student sees own delivery history" on public.notification_deliveries for select to authenticated using (auth.uid()=user_id);
