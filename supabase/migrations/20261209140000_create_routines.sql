-- Fase 3: rutinas. Una rutina agrupa ejercicios ordenados y se asigna a 0..7 dias de la semana.
-- El usuario decide cuantas rutinas tiene; no hay limite por semana.
-- Archivada (archived_at) = oculta de lo activo; borrar elimina la rutina (days/exercises en cascada).

-- ---------------------------------------------------------------------------
-- routines
-- ---------------------------------------------------------------------------
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Permite FK compuestas (routine_id, user_id) desde las tablas hijas: las FK no pasan por RLS.
  constraint routines_id_user_id_key unique (id, user_id),
  constraint routines_name_length check (char_length(btrim(name)) between 1 and 60)
);

comment on table public.routines is 'Rutinas del usuario. archived_at no nulo = archivada.';

-- Nombre unico por usuario solo entre las activas.
create unique index routines_user_active_name_key
  on public.routines (user_id, lower(name))
  where archived_at is null;

create index routines_user_archived_idx
  on public.routines (user_id, archived_at);

create trigger routines_set_updated_at
  before update on public.routines
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- routine_days: dias ISO (1 = lunes .. 7 = domingo) en que se hace la rutina
-- ---------------------------------------------------------------------------
create table public.routine_days (
  routine_id uuid not null,
  user_id uuid not null default auth.uid(),
  weekday smallint not null,
  created_at timestamptz not null default now(),

  constraint routine_days_pkey primary key (routine_id, weekday),
  constraint routine_days_weekday_range check (weekday between 1 and 7),
  constraint routine_days_routine_fk foreign key (routine_id, user_id)
    references public.routines (id, user_id) on delete cascade
);

comment on table public.routine_days is 'Dias de la semana (ISO 1-7) asignados a una rutina. Sin filas = sin dia asignado.';

-- Fase 4/5: "que rutinas toca hoy" busca por (user_id, weekday).
create index routine_days_user_weekday_idx
  on public.routine_days (user_id, weekday);

-- ---------------------------------------------------------------------------
-- routine_exercises: ejercicios de la rutina, ordenados por position
-- ---------------------------------------------------------------------------
create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  routine_id uuid not null,
  exercise_id uuid not null,
  position smallint not null,
  -- Objetivo opcional por rutina; si es null se hereda el del ejercicio.
  target_sets smallint,
  target_reps_min smallint,
  target_reps_max smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint routine_exercises_position_range check (position between 1 and 500),
  constraint routine_exercises_target_sets_range check (target_sets is null or target_sets between 1 and 20),
  constraint routine_exercises_target_reps_range check (
    (target_reps_min is null and target_reps_max is null)
    or (
      target_reps_min is not null and target_reps_max is not null
      and target_reps_min between 1 and 100
      and target_reps_max between 1 and 100
      and target_reps_max >= target_reps_min
    )
  ),
  constraint routine_exercises_routine_fk foreign key (routine_id, user_id)
    references public.routines (id, user_id) on delete cascade,
  -- Sin on delete restrict: RESTRICT se evalua de inmediato y rompe el borrado en cascada de un usuario
  -- (profiles -> exercises y routines). NO ACTION se comprueba al final de la sentencia y aun asi impide
  -- borrar un ejercicio que siga en una rutina.
  constraint routine_exercises_exercise_fk foreign key (exercise_id, user_id)
    references public.exercises (id, user_id),
  constraint routine_exercises_routine_exercise_key unique (routine_id, exercise_id),
  -- Diferida: permite reordenar intercambiando posiciones dentro de una misma transaccion.
  constraint routine_exercises_routine_position_key unique (routine_id, position)
    deferrable initially deferred
);

comment on table public.routine_exercises is 'Ejercicios de una rutina con su orden. Un ejercicio aparece una sola vez por rutina.';

create index routine_exercises_exercise_idx
  on public.routine_exercises (exercise_id, user_id);

create trigger routine_exercises_set_updated_at
  before update on public.routine_exercises
  for each row execute function private.set_updated_at();

-- Solo se pueden agregar ejercicios activos (defensa en profundidad; el caso de uso ya lo valida).
-- Corre como invoker: la RLS de exercises aplica.
create function private.ensure_routine_exercise_active()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.exercises e
    where e.id = new.exercise_id
      and e.user_id = new.user_id
      and e.archived_at is null
  ) then
    raise exception 'exercise_not_active' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger routine_exercises_ensure_active
  before insert on public.routine_exercises
  for each row execute function private.ensure_routine_exercise_active();

-- ---------------------------------------------------------------------------
-- RLS por operacion; el usuario solo ve y modifica lo suyo
-- ---------------------------------------------------------------------------
alter table public.routines enable row level security;
alter table public.routine_days enable row level security;
alter table public.routine_exercises enable row level security;

create policy "routines_select_own" on public.routines for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "routines_insert_own" on public.routines for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "routines_update_own" on public.routines for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "routines_delete_own" on public.routines for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "routine_days_select_own" on public.routine_days for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "routine_days_insert_own" on public.routine_days for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "routine_days_delete_own" on public.routine_days for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "routine_exercises_select_own" on public.routine_exercises for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "routine_exercises_insert_own" on public.routine_exercises for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "routine_exercises_update_own" on public.routine_exercises for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "routine_exercises_delete_own" on public.routine_exercises for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- GRANT explicitos (las tablas nuevas ya no se exponen solas a la Data API). anon sin acceso.
-- user_id de las tablas hijas se rellena con el default auth.uid() y ademas lo exige la FK compuesta.
-- ---------------------------------------------------------------------------
revoke all on table public.routines, public.routine_days, public.routine_exercises from anon, authenticated;

grant select, delete on table public.routines to authenticated;
grant insert (user_id, name) on table public.routines to authenticated;
grant update (name, archived_at) on table public.routines to authenticated;

grant select, delete on table public.routine_days to authenticated;
grant insert (routine_id, weekday) on table public.routine_days to authenticated;

grant select, delete on table public.routine_exercises to authenticated;
grant insert (routine_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
  on table public.routine_exercises to authenticated;
grant update (position, target_sets, target_reps_min, target_reps_max)
  on table public.routine_exercises to authenticated;

-- ---------------------------------------------------------------------------
-- RPC atomicas (security invoker: la RLS aplica). Una funcion = una transaccion.
-- ---------------------------------------------------------------------------

-- Reemplaza los dias de una rutina (0..7). Sin rutina visible -> P0002.
create function public.set_routine_days(p_routine_id uuid, p_weekdays smallint[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (select 1 from public.routines r where r.id = p_routine_id) then
    raise exception 'routine_not_found' using errcode = 'P0002';
  end if;

  delete from public.routine_days where routine_id = p_routine_id;

  insert into public.routine_days (routine_id, weekday)
  select p_routine_id, d
  from (select distinct unnest(p_weekdays) as d) s;
end;
$$;

-- Fija el orden de los ejercicios: p_exercise_ids debe contener exactamente los de la rutina.
-- Orden invalido -> 22023. La unicidad de position es diferida, asi que el intercambio es valido.
create function public.reorder_routine_exercises(p_routine_id uuid, p_exercise_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_total int;
  v_given int := coalesce(array_length(p_exercise_ids, 1), 0);
  v_updated int;
begin
  select count(*) into v_total from public.routine_exercises where routine_id = p_routine_id;

  if v_total <> v_given
     or (select count(distinct x) from unnest(p_exercise_ids) as x) <> v_given then
    raise exception 'invalid_order' using errcode = '22023';
  end if;

  update public.routine_exercises re
  set position = t.ord::smallint
  from unnest(p_exercise_ids) with ordinality as t(exercise_id, ord)
  where re.routine_id = p_routine_id
    and re.exercise_id = t.exercise_id;

  get diagnostics v_updated = row_count;
  if v_updated <> v_total then
    raise exception 'invalid_order' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.set_routine_days(uuid, smallint[]) from public, anon;
revoke execute on function public.reorder_routine_exercises(uuid, uuid[]) from public, anon;
grant execute on function public.set_routine_days(uuid, smallint[]) to authenticated;
grant execute on function public.reorder_routine_exercises(uuid, uuid[]) to authenticated;
