-- Roles del panel: 'dueno' (todo) y 'barbero' (solo ve y gestiona citas)
alter table public.admins add column if not exists role text not null default 'dueno'
  check (role in ('dueno', 'barbero'));
alter table public.admins add column if not exists created_at timestamptz not null default now();

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()) and role = 'dueno');
$$;

drop policy "admin gestiona" on public.settings;
drop policy "admin gestiona" on public.services;
drop policy "admin gestiona" on public.barbers;
drop policy "admin gestiona" on public.working_hours;
create policy "dueno gestiona" on public.settings for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "dueno gestiona" on public.services for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "dueno gestiona" on public.barbers for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "dueno gestiona" on public.working_hours for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy "admin sube fotos" on storage.objects;
drop policy "admin edita fotos" on storage.objects;
drop policy "admin borra fotos" on storage.objects;
create policy "dueno sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'servicios' and (select public.is_owner()));
create policy "dueno edita fotos" on storage.objects for update to authenticated
  using (bucket_id = 'servicios' and (select public.is_owner()));
create policy "dueno borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'servicios' and (select public.is_owner()));
