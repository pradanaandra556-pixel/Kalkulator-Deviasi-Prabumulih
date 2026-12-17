create table public.master_gapeka(train_no text primary key, train_name text not null, schedules jsonb not null, pos bigint not null default 0);
create table public.kalender_config(id int primary key check(id=1), anchor date not null, hours jsonb not null, groups jsonb not null);
create table public.kalender_override(key text primary key, code text not null check(code in('P','S','M','L','C')));
create table public.editors(user_id uuid primary key references auth.users on delete cascade);
alter table public.editors enable row level security;
create function public.is_editor() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.editors where user_id=auth.uid()) $$;
do $$ declare t text; begin
 foreach t in array array['master_gapeka','kalender_config','kalender_override'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('grant select on public.%I to anon, authenticated',t);
  execute format('grant insert,update,delete on public.%I to authenticated',t);
  execute format('create policy baca on public.%I for select using(true)',t);
  execute format('create policy tulis on public.%I for all to authenticated using(public.is_editor()) with check(public.is_editor())',t);
  execute format('alter publication supabase_realtime add table public.%I',t);
 end loop; end $$;
