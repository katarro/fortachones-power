-- "Ultima vez": devuelve TODAS las series (por posicion) de la ultima sesion previa en que se hizo cada ejercicio.
-- Antes devolvia solo la ultima serie. Cambia el tipo de retorno (agrega set_position), asi que se recrea la funcion.
-- Sesion mas reciente = performed_on desc, luego started_at desc; se excluye la sesion actual.
-- security invoker: la RLS de workout_sets / workout_sessions aplica.

drop function public.last_exercise_sets(uuid[], uuid);

create function public.last_exercise_sets(p_exercise_ids uuid[], p_exclude_session_id uuid default null)
returns table (exercise_id uuid, set_position smallint, reps smallint, weight_kg numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  with last_session as (
    select distinct on (s.exercise_id) s.exercise_id, s.session_id
    from public.workout_sets s
    join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
    where s.exercise_id = any (p_exercise_ids)
      and (p_exclude_session_id is null or s.session_id <> p_exclude_session_id)
    order by s.exercise_id, w.performed_on desc, w.started_at desc
  )
  select s.exercise_id, s."position" as set_position, s.reps, s.weight_kg
  from public.workout_sets s
  join last_session l on l.exercise_id = s.exercise_id and l.session_id = s.session_id
  order by s.exercise_id, s."position"
$$;

revoke execute on function public.last_exercise_sets(uuid[], uuid) from public, anon;
grant execute on function public.last_exercise_sets(uuid[], uuid) to authenticated;
