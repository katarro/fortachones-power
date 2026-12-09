-- Fase 2: catalogo de ejercicios por usuario.
-- Archivado = soft-delete (archived_at). El historial futuro referenciara estas filas con FK restrict.

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null,
  muscle_group text not null,
  target_sets smallint not null,
  target_reps_min smallint not null,
  target_reps_max smallint not null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Permite FK compuestas (exercise_id, user_id) desde tablas hijas: las FK no pasan por RLS.
  constraint exercises_id_user_id_key unique (id, user_id),
  constraint exercises_name_length check (char_length(btrim(name)) between 1 and 80),
  constraint exercises_muscle_group_valid check (
    muscle_group in (
      'Pecho', 'Espalda', 'Hombros', 'Biceps', 'Triceps', 'Antebrazo', 'Cuadriceps',
      'Isquios', 'Gluteos', 'Pantorrilla', 'Core', 'Cardio', 'Otro'
    )
  ),
  constraint exercises_target_sets_range check (target_sets between 1 and 20),
  constraint exercises_target_reps_min_range check (target_reps_min between 1 and 100),
  constraint exercises_target_reps_max_range check (target_reps_max between 1 and 100),
  constraint exercises_target_reps_order check (target_reps_max >= target_reps_min)
);

comment on table public.exercises is 'Ejercicios del usuario. archived_at no nulo = archivado (se conserva para el historial).';

-- Nombre unico por usuario solo entre los activos (permite reutilizar el nombre de un archivado).
create unique index exercises_user_active_name_key
  on public.exercises (user_id, lower(name))
  where archived_at is null;

create index exercises_user_archived_idx
  on public.exercises (user_id, archived_at);

create trigger exercises_set_updated_at
  before update on public.exercises
  for each row execute function private.set_updated_at();

alter table public.exercises enable row level security;

-- RLS por operacion; el usuario solo ve y modifica lo suyo.
create policy "exercises_select_own"
  on public.exercises for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "exercises_insert_own"
  on public.exercises for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "exercises_update_own"
  on public.exercises for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "exercises_delete_own"
  on public.exercises for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- GRANT explicitos (las tablas nuevas ya no se exponen solas a la Data API). anon sin acceso.
-- Insert/update por columna: id, timestamps y user_id (inmutable) no los escribe el cliente en updates.
revoke all on table public.exercises from anon, authenticated;
grant select, delete on table public.exercises to authenticated;
grant insert (user_id, name, muscle_group, target_sets, target_reps_min, target_reps_max)
  on table public.exercises to authenticated;
grant update (name, muscle_group, target_sets, target_reps_min, target_reps_max, archived_at)
  on table public.exercises to authenticated;
