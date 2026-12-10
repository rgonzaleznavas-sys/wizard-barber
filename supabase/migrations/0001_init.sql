-- ============================================================
-- Barbería: esquema inicial (servicios, barberos, horarios, citas)
-- Ejecutar en Supabase > SQL Editor
-- ============================================================

create extension if not exists btree_gist with schema extensions;

-- Ajustes generales (una sola fila)
create table public.settings (
  id boolean primary key default true check (id),
  timezone text not null default 'America/Panama',
  slot_minutes int not null default 30 check (slot_minutes between 5 and 120),
  min_notice_minutes int not null default 60
);
insert into public.settings default values;

create table public.services (
  id bigint generated always as identity primary key,
  name text not null,
  description text,
  duration_min int not null check (duration_min > 0),
  price numeric(10,2) not null default 0,
  active boolean not null default true,
  sort int not null default 0
);

create table public.barbers (
  id bigint generated always as identity primary key,
  name text not null,
  bio text,
  photo_url text,
  active boolean not null default true,
  sort int not null default 0
);

-- Horario de la barbería por día de la semana (0 = domingo ... 6 = sábado)
create table public.working_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  open_time time not null,
  close_time time not null,
  check (close_time > open_time)
);

create table public.appointments (
  id bigint generated always as identity primary key,
  service_id bigint not null references public.services(id),
  barber_id bigint not null references public.barbers(id),
  customer_name text not null check (length(customer_name) between 2 and 80),
  customer_phone text not null check (length(customer_phone) between 6 and 20),
  notes text check (length(notes) <= 300),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pendiente'
    check (status in ('pendiente', 'confirmada', 'completada', 'cancelada')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Evita dos citas activas del mismo barbero que se crucen
  constraint no_double_booking exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelada')
);
create index appointments_service_id_idx on public.appointments (service_id);
create index appointments_starts_at_idx on public.appointments (starts_at);

create index appointments_barber_id_idx on public.appointments (barber_id);

-- Usuarios con acceso al panel de administración
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ---------------- RLS ----------------
alter table public.settings enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.working_hours enable row level security;
alter table public.appointments enable row level security;
alter table public.admins enable row level security;

create policy "lectura publica" on public.settings for select using (true);
create policy "lectura publica" on public.services for select using (active or (select public.is_admin()));
create policy "lectura publica" on public.barbers for select using (active or (select public.is_admin()));
create policy "lectura publica" on public.working_hours for select using (true);

create policy "admin gestiona" on public.settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin gestiona" on public.services for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin gestiona" on public.barbers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin gestiona" on public.working_hours for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Los clientes NO leen citas directamente (privacidad); solo los admins
create policy "admin ve citas" on public.appointments for select to authenticated
  using ((select public.is_admin()));
create policy "admin edita citas" on public.appointments for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin se ve" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------- Funciones públicas ----------------

-- Horarios disponibles de un barbero para un servicio en un día (fecha local de la barbería)
create or replace function public.get_available_slots(p_barber_id bigint, p_service_id bigint, p_day date)
returns setof timestamptz
language plpgsql stable security definer set search_path = ''
as $$
declare
  s public.settings;
  wh public.working_hours;
  dur int;
  t timestamptz;
  day_end timestamptz;
begin
  select * into s from public.settings limit 1;
  select duration_min into dur from public.services where id = p_service_id and active;
  if dur is null then return; end if;
  if not exists (select 1 from public.barbers where id = p_barber_id and active) then return; end if;
  select * into wh from public.working_hours where weekday = extract(dow from p_day);
  if not found then return; end if;

  t := (p_day + wh.open_time) at time zone s.timezone;
  day_end := (p_day + wh.close_time) at time zone s.timezone;

  while t + make_interval(mins => dur) <= day_end loop
    if t >= now() + make_interval(mins => s.min_notice_minutes)
       and not exists (
         select 1 from public.appointments a
         where a.barber_id = p_barber_id and a.status <> 'cancelada'
           and tstzrange(a.starts_at, a.ends_at) && tstzrange(t, t + make_interval(mins => dur))
       ) then
      return next t;
    end if;
    t := t + make_interval(mins => s.slot_minutes);
  end loop;
end;
$$;

-- Crear una cita validando servicio, barbero, horario y disponibilidad
create or replace function public.book_appointment(
  p_service_id bigint, p_barber_id bigint, p_starts_at timestamptz,
  p_name text, p_phone text, p_notes text default null
)
returns bigint
language plpgsql volatile security definer set search_path = ''
as $$
declare
  s public.settings;
  dur int;
  local_day date;
  new_id bigint;
begin
  select * into s from public.settings limit 1;
  select duration_min into dur from public.services where id = p_service_id and active;
  if dur is null then raise exception 'Servicio no disponible'; end if;

  local_day := (p_starts_at at time zone s.timezone)::date;
  if not exists (
    select 1 from public.get_available_slots(p_barber_id, p_service_id, local_day) x where x = p_starts_at
  ) then
    raise exception 'Ese horario ya no está disponible';
  end if;

  insert into public.appointments (service_id, barber_id, customer_name, customer_phone, notes, starts_at, ends_at)
  values (p_service_id, p_barber_id, trim(p_name), trim(p_phone), nullif(trim(p_notes), ''),
          p_starts_at, p_starts_at + make_interval(mins => dur))
  returning id into new_id;
  return new_id;
exception when exclusion_violation then
  raise exception 'Ese horario ya no está disponible';
end;
$$;

revoke all on function public.get_available_slots(bigint, bigint, date) from public;
revoke all on function public.book_appointment(bigint, bigint, timestamptz, text, text, text) from public;
grant execute on function public.get_available_slots(bigint, bigint, date) to anon, authenticated;
grant execute on function public.book_appointment(bigint, bigint, timestamptz, text, text, text) to anon, authenticated;

-- ---------------- Datos de ejemplo (editar a gusto) ----------------
insert into public.services (name, description, duration_min, price, sort) values
  ('Corte clásico', 'Corte a tijera o máquina con acabado a navaja', 30, 10, 1),
  ('Fade / Degradado', 'Degradado preciso con diseño a elección', 45, 12, 2),
  ('Barba', 'Perfilado, toalla caliente y aceite', 30, 8, 3),
  ('Corte + Barba', 'El combo completo del mago', 60, 18, 4);

insert into public.barbers (name, bio, sort) values
  ('Barbero 1', 'Especialista en fades', 1),
  ('Barbero 2', 'Clásicos y barbas', 2);

insert into public.working_hours (weekday, open_time, close_time) values
  (1, '09:00', '19:00'), (2, '09:00', '19:00'), (3, '09:00', '19:00'),
  (4, '09:00', '19:00'), (5, '09:00', '20:00'), (6, '09:00', '18:00');
