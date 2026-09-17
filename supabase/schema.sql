-- ============================================================
-- Esquema para el sistema de turnos de un peluquero individual
-- Correr esto en el SQL Editor de Supabase
-- ============================================================

create extension if not exists "pgcrypto";

-- Turnos reservados
create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_phone text not null,
  date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'confirmed', -- confirmed | cancelled
  cancellation_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create unique index appointments_cancellation_token_idx
  on appointments (cancellation_token);

-- Evita que dos personas reserven el mismo horario (protección ante clics simultáneos)
create unique index appointments_no_double_book
  on appointments (date, start_time)
  where status = 'confirmed';

-- Días y horarios en los que el peluquero trabaja
-- day_of_week: 0 = domingo, 1 = lunes ... 6 = sábado
create table availability (
  id uuid primary key default gen_random_uuid(),
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null
);

-- Días puntuales bloqueados (feriados, vacaciones, etc.)
create table blocked_dates (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  reason text
);

-- ============================================================
-- Seguridad (RLS)
-- ============================================================
alter table appointments enable row level security;
alter table availability enable row level security;
alter table blocked_dates enable row level security;

-- Cualquiera puede leer la disponibilidad y los días bloqueados
-- (se necesita para calcular los horarios libres desde la página pública)
create policy "public read availability"
  on availability for select using (true);

create policy "public read blocked_dates"
  on blocked_dates for select using (true);

-- Cualquiera puede crear un turno (reservar), pero NO puede leer
-- la tabla de turnos directamente (así no se ve el nombre/teléfono de otros clientes)
create policy "public can insert appointment"
  on appointments for insert with check (true);

-- Función que expone SOLO los horarios ocupados (sin nombre ni teléfono)
-- para que la página pública pueda filtrar los turnos ya tomados
create or replace function public.get_taken_slots(p_date date)
returns table(start_time time, end_time time)
language sql
security definer
set search_path = public
as $$
  select start_time, end_time
  from appointments
  where date = p_date and status = 'confirmed';
$$;

grant execute on function public.get_taken_slots(date) to anon;

-- Consultar un turno por su token de cancelación (sin exponer otros turnos)
create or replace function public.get_appointment_by_token(p_token uuid)
returns table(date date, start_time time, end_time time, status text)
language sql
security definer
set search_path = public
as $$
  select date, start_time, end_time, status
  from appointments
  where cancellation_token = p_token;
$$;

grant execute on function public.get_appointment_by_token(uuid) to anon;

-- Cancelar un turno por su token
create or replace function public.cancel_appointment_by_token(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count int;
begin
  update appointments
  set status = 'cancelled'
  where cancellation_token = p_token and status = 'confirmed';

  get diagnostics updated_count = row_count;
  return updated_count > 0;
end;
$$;

grant execute on function public.cancel_appointment_by_token(uuid) to anon;

-- Nada más tiene policy de select/update/delete para el rol anon:
-- el panel de administración usa la Service Role Key desde el servidor
-- (rutas /api/admin/*), que ignora RLS por completo.
