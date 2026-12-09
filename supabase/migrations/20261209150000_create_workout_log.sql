-- Fase 4: registro de entrenamiento.
-- workout_sessions (varias por dia), workout_sets (una fila por serie realizada) y set_drops (bajadas de una serie).
-- Lo realizado vive aparte de lo planificado: la rutina nunca se modifica al entrenar.
-- Todas las tablas hijas llevan user_id + FK compuesta (parent_id, user_id): las FK no pasan por RLS.

-- ---------------------------------------------------------------------------
-- workout_sessions
-- ---------------------------------------------------------------------------
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Rutina de origen (null = sesion libre, o rutina borrada despues).
  routine_id uuid,
  -- Fecha local de America/Santiago, calculada en el servidor de la app (nunca la del cliente).
  performed_on date not null,
  started_at timestamptz not null default now(),
  -- null = sesion abierta (la vista Hoy la retoma).
  finished_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint workout_sessions_id_user_id_key unique (id, user_id),
  constraint workout_sessions_notes_length check (notes is null or char_length(notes) <= 500),
  -- Solo se anula routine_id (no user_id) al borrar la rutina.
  constraint workout_sessions_routine_fk foreign key (routine_id, user_id)
    references public.routines (id, user_id) on delete set null (routine_id)
);

comment on table public.workout_sessions is 'Sesiones de entrenamiento. Varias por dia; routine_id null = sesion libre.';

-- Historial por fecha, "sesiones de hoy" y detalle/progreso.
create index workout_sessions_user_date_idx
  on public.workout_sessions (user_id, performed_on desc, started_at desc);

-- Soporta la FK a routines (set null al borrar la rutina).
create index workout_sessions_routine_idx
  on public.workout_sessions (routine_id, user_id)
  where routine_id is not null;

create trigger workout_sessions_set_updated_at
  before update on public.workout_sessions
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- workout_sets: una fila por serie realizada (reps y peso reales)
-- ---------------------------------------------------------------------------
create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  session_id uuid not null,
  exercise_id uuid not null,
  position smallint not null,
  reps smallint not null,
  weight_kg numeric(6, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint workout_sets_id_user_id_key unique (id, user_id),
  constraint workout_sets_position_range check (position between 1 and 500),
  constraint workout_sets_reps_range check (reps between 1 and 999),
  constraint workout_sets_weight_range check (weight_kg >= 0 and weight_kg <= 999.99),
  constraint workout_sets_session_fk foreign key (session_id, user_id)
    references public.workout_sessions (id, user_id) on delete cascade,
  -- NO ACTION (no RESTRICT): RESTRICT se evalua de inmediato y rompe el borrado en cascada de un usuario;
  -- NO ACTION se comprueba al final de la sentencia y aun asi impide borrar un ejercicio con historial.
  constraint workout_sets_exercise_fk foreign key (exercise_id, user_id)
    references public.exercises (id, user_id),
  -- Diferida: permite renumerar dentro de una misma transaccion.
  constraint workout_sets_session_exercise_position_key unique (session_id, exercise_id, position)
    deferrable initially deferred
);

comment on table public.workout_sets is 'Series realizadas: una fila por serie, independiente de lo planificado.';

-- Series de una sesion (la unique (session_id, exercise_id, position) tambien sirve para session_id).
-- Historial y progreso por ejercicio, ordenado por antiguedad.
create index workout_sets_user_exercise_created_idx
  on public.workout_sets (user_id, exercise_id, created_at desc);

-- Soporta la FK a exercises.
create index workout_sets_exercise_idx
  on public.workout_sets (exercise_id, user_id);

create trigger workout_sets_set_updated_at
  before update on public.workout_sets
  for each row execute function private.set_updated_at();

-- Solo se pueden registrar series de ejercicios activos (defensa en profundidad; el caso de uso ya lo valida).
-- Corre como invoker: la RLS de exercises aplica.
create function private.ensure_workout_set_exercise_active()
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

create trigger workout_sets_ensure_active
  before insert on public.workout_sets
  for each row execute function private.ensure_workout_set_exercise_active();

-- ---------------------------------------------------------------------------
-- set_drops: bajadas (dropsets) asociadas a una serie
-- ---------------------------------------------------------------------------
create table public.set_drops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  set_id uuid not null,
  position smallint not null,
  reps smallint not null,
  weight_kg numeric(6, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint set_drops_position_range check (position between 1 and 10),
  constraint set_drops_reps_range check (reps between 1 and 999),
  constraint set_drops_weight_range check (weight_kg >= 0 and weight_kg <= 999.99),
  constraint set_drops_set_fk foreign key (set_id, user_id)
    references public.workout_sets (id, user_id) on delete cascade,
  constraint set_drops_set_position_key unique (set_id, position)
    deferrable initially deferred
);

comment on table public.set_drops is 'Dropsets: bajadas de peso encadenadas a una serie. Se borran con su serie.';

-- unique (set_id, position) ya cubre las consultas por set_id.
create index set_drops_user_idx
  on public.set_drops (user_id);

create trigger set_drops_set_updated_at
  before update on public.set_drops
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS por operacion; el usuario solo ve y modifica lo suyo
-- ---------------------------------------------------------------------------
alter table public.workout_sessions enable row level security;
alter table public.workout_sets enable row level security;
alter table public.set_drops enable row level security;

create policy "workout_sessions_select_own" on public.workout_sessions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "workout_sessions_insert_own" on public.workout_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "workout_sessions_update_own" on public.workout_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "workout_sessions_delete_own" on public.workout_sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "workout_sets_select_own" on public.workout_sets for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "workout_sets_insert_own" on public.workout_sets for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "workout_sets_update_own" on public.workout_sets for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "workout_sets_delete_own" on public.workout_sets for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "set_drops_select_own" on public.set_drops for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "set_drops_insert_own" on public.set_drops for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "set_drops_update_own" on public.set_drops for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "set_drops_delete_own" on public.set_drops for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- GRANT explicitos por columna (las tablas nuevas ya no se exponen solas a la Data API). anon sin acceso.
-- user_id se rellena con el default auth.uid() y ademas lo exige la FK compuesta.
-- ---------------------------------------------------------------------------
revoke all on table public.workout_sessions, public.workout_sets, public.set_drops from anon, authenticated;

grant select, delete on table public.workout_sessions to authenticated;
grant insert (routine_id, performed_on, notes) on table public.workout_sessions to authenticated;
grant update (performed_on, notes, finished_at) on table public.workout_sessions to authenticated;

grant select, delete on table public.workout_sets to authenticated;
grant insert (session_id, exercise_id, position, reps, weight_kg) on table public.workout_sets to authenticated;
grant update (reps, weight_kg) on table public.workout_sets to authenticated;

grant select, delete on table public.set_drops to authenticated;
grant insert (set_id, position, reps, weight_kg) on table public.set_drops to authenticated;
grant update (reps, weight_kg) on table public.set_drops to authenticated;

-- ---------------------------------------------------------------------------
-- RPC de lectura (security invoker: la RLS aplica).
-- Ultima serie registrada de cada ejercicio en el entrenamiento anterior a la sesion actual:
-- sesion mas reciente (fecha, luego hora de inicio) y, dentro de ella, la ultima serie por posicion.
-- Alimenta "repetir serie anterior" cuando la sesion actual aun no tiene series de ese ejercicio.
-- ---------------------------------------------------------------------------
create function public.last_exercise_sets(p_exercise_ids uuid[], p_exclude_session_id uuid default null)
returns table (exercise_id uuid, reps smallint, weight_kg numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct on (s.exercise_id) s.exercise_id, s.reps, s.weight_kg
  from public.workout_sets s
  join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
  where s.exercise_id = any (p_exercise_ids)
    and (p_exclude_session_id is null or s.session_id <> p_exclude_session_id)
  order by s.exercise_id, w.performed_on desc, w.started_at desc, s.position desc
$$;

revoke execute on function public.last_exercise_sets(uuid[], uuid) from public, anon;
grant execute on function public.last_exercise_sets(uuid[], uuid) to authenticated;
