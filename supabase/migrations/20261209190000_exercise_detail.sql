-- Fase 7: detalle de ejercicio (historial por sesion, record y evolucion).
-- Dos RPC de solo lectura, security invoker: la RLS de workout_sessions / workout_sets / set_drops aplica,
-- asi que un ejercicio ajeno o inexistente devuelve cero filas. Series principales Y dropsets cuentan por igual.
-- performed_on ya es la fecha local de Santiago (la fija el servidor de la app al crear la sesion).

-- ---------------------------------------------------------------------------
-- Historial paginado por sesion (keyset), de la mas reciente a la mas antigua.
-- Orden total: (performed_on, started_at, id) descendente. El cursor es el id de la ultima sesion recibida;
-- la funcion resuelve su (performed_on, started_at) y devuelve las anteriores. Un cursor ajeno no resuelve
-- (RLS) y la comparacion con null no devuelve filas.
-- Indices: workout_sessions_user_date_idx recorre las sesiones en orden y se detiene en el limite;
-- el EXISTS usa workout_sets_session_exercise_position_key (session_id, exercise_id, position);
-- set_drops por unique (set_id, position). Sin N+1: una sola sentencia con las series y sus bajadas en jsonb.
-- ---------------------------------------------------------------------------
create function public.exercise_history(
  p_exercise_id uuid,
  p_limit integer default 10,
  p_after_session_id uuid default null
)
returns table (session_id uuid, performed_on date, started_at timestamptz, sets jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  with page as (
    select w.id, w.user_id, w.performed_on, w.started_at
    from public.workout_sessions w
    where exists (
        select 1
        from public.workout_sets x
        where x.session_id = w.id
          and x.user_id = w.user_id
          and x.exercise_id = p_exercise_id
      )
      and (
        p_after_session_id is null
        or (w.performed_on, w.started_at, w.id) < (
          select a.performed_on, a.started_at, a.id
          from public.workout_sessions a
          where a.id = p_after_session_id
        )
      )
    order by w.performed_on desc, w.started_at desc, w.id desc
    limit least(greatest(p_limit, 1), 51)
  )
  select p.id as session_id,
         p.performed_on,
         p.started_at,
         jsonb_agg(
           jsonb_build_object(
             'position', s.position,
             'reps', s.reps,
             'weight_kg', s.weight_kg,
             'drops', coalesce(d.drops, '[]'::jsonb)
           )
           order by s.position
         ) as sets
  from page p
  join public.workout_sets s
    on s.session_id = p.id and s.user_id = p.user_id and s.exercise_id = p_exercise_id
  left join lateral (
    select jsonb_agg(
             jsonb_build_object('position', x.position, 'reps', x.reps, 'weight_kg', x.weight_kg)
             order by x.position
           ) as drops
    from public.set_drops x
    where x.set_id = s.id and x.user_id = s.user_id
  ) d on true
  group by p.id, p.performed_on, p.started_at
  order by p.performed_on desc, p.started_at desc, p.id desc
$$;

revoke execute on function public.exercise_history(uuid, integer, uuid) from public, anon;
grant execute on function public.exercise_history(uuid, integer, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Mejor levantamiento de cada sesion (mayor peso; desempate por mas reps), series principales y dropsets.
-- Una fila por sesion en orden cronologico: alimenta el record (la app aplica el desempate global) y el
-- grafico de peso maximo por sesion sin traer todas las series.
-- ---------------------------------------------------------------------------
create function public.exercise_session_peaks(p_exercise_id uuid)
returns table (session_id uuid, performed_on date, started_at timestamptz, weight_kg numeric, reps smallint)
language sql
stable
security invoker
set search_path = ''
as $$
  with lifts as (
    select w.id as session_id, w.performed_on, w.started_at, s.reps, s.weight_kg
    from public.workout_sets s
    join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
    where s.exercise_id = p_exercise_id
    union all
    select w.id, w.performed_on, w.started_at, d.reps, d.weight_kg
    from public.workout_sets s
    join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
    join public.set_drops d on d.set_id = s.id and d.user_id = s.user_id
    where s.exercise_id = p_exercise_id
  ),
  peaks as (
    select distinct on (l.session_id)
           l.session_id, l.performed_on, l.started_at, l.weight_kg, l.reps
    from lifts l
    order by l.session_id, l.weight_kg desc, l.reps desc
  )
  select p.session_id, p.performed_on, p.started_at, p.weight_kg, p.reps
  from peaks p
  order by p.performed_on, p.started_at, p.session_id
$$;

revoke execute on function public.exercise_session_peaks(uuid) from public, anon;
grant execute on function public.exercise_session_peaks(uuid) to authenticated;
