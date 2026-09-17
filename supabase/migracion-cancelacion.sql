-- ============================================================
-- Migración: permitir que el cliente cancele su propio turno
-- Correr esto en el SQL Editor de tu proyecto de Supabase existente
-- (no hace falta tocar lo que ya tenías cargado)
-- ============================================================

-- Cada turno tiene un token secreto único. El link de cancelación
-- lo usa para encontrar el turno sin necesitar login ni exponer
-- los turnos de otros clientes.
alter table appointments
  add column if not exists cancellation_token uuid not null default gen_random_uuid();

create unique index if not exists appointments_cancellation_token_idx
  on appointments (cancellation_token);

-- Consultar un turno por su token (solo lo esencial, sin exponer
-- nombre/teléfono de otros turnos)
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

-- Cancelar un turno por su token. Devuelve true si lo canceló,
-- false si el token no existe o el turno ya estaba cancelado.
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
