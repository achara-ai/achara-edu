-- Roles stored in a dedicated table (never on user metadata)
create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

-- Student reviews: every signed-in student can submit; only admins read all
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
grant select, insert on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Students submit own reviews"
  on public.reviews for insert to authenticated
  with check (user_id = auth.uid());
create policy "Students read own reviews, admins read all"
  on public.reviews for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- Admin listing with student emails resolved server-side
create or replace function public.list_all_reviews()
returns table (
  id uuid, user_id uuid, rating smallint, comment text,
  created_at timestamptz, email text
)
language sql stable security definer set search_path = public
as $$
  select r.id, r.user_id, r.rating, r.comment, r.created_at, u.email
  from public.reviews r
  join auth.users u on u.id = r.user_id
  where public.has_role(auth.uid(), 'admin')
  order by r.created_at desc
$$;
revoke execute on function public.list_all_reviews() from anon, authenticated;
grant execute on function public.list_all_reviews() to authenticated;

-- Per-user offline music selection, synced across devices
create table public.music_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  track_id text not null,
  saved boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (user_id, track_id)
);
grant select, insert, update, delete on public.music_library to authenticated;
grant all on public.music_library to service_role;
alter table public.music_library enable row level security;
create policy "Users manage own music library"
  on public.music_library for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Grant admin automatically when the owner signs in with the support account
create or replace function public.assign_admin_on_signup()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if lower(new.email) = 'achara.support@gmail.com' then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created_assign_admin
  after insert on auth.users
  for each row execute function public.assign_admin_on_signup();