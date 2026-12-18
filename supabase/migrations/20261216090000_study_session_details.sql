alter table public.focus_sessions add column if not exists study_source text not null default 'self' check (study_source in ('self','achara'));
alter table public.focus_sessions add column if not exists subject text not null default 'Unknown';
alter table public.focus_sessions add column if not exists topic text not null default 'Unknown';
alter table public.focus_sessions add column if not exists confidence integer check (confidence between 1 and 5);
