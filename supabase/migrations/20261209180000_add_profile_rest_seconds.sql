-- Fase 6.5: tiempo de descanso configurable por usuario (cronometro de cuenta regresiva en /hoy).
-- Mismo patron que weight_step_kg: columna en profiles + GRANT de update por columna.

alter table public.profiles
  add column rest_seconds integer not null default 180;

alter table public.profiles
  add constraint profiles_rest_seconds_range check (rest_seconds between 5 and 3600);

comment on column public.profiles.rest_seconds is 'Duracion del descanso entre series en segundos (5 a 3600). Por defecto 180 (3 min).';

-- select ya esta concedido a nivel de tabla; la politica profiles_update_own limita a la fila propia.
grant update (rest_seconds) on table public.profiles to authenticated;
