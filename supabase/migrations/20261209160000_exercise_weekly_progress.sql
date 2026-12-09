-- Fase 6: progreso semanal por ejercicio.
-- Devuelve, por semana ISO (lunes) con datos, el peso maximo y el volumen (sum reps*kg) de un ejercicio.
-- Series principales Y dropsets cuentan para ambos. Las semanas sin datos NO se devuelven (la app las rellena).
-- security invoker: la RLS de las tres tablas aplica, un ejercicio ajeno devuelve cero filas.
-- performed_on ya es la fecha local de Santiago, asi que date_trunc('week') sobre un date da el lunes correcto.
-- Indices: workout_sets_user_exercise_created_idx (user_id, exercise_id, ...) / workout_sets_exercise_idx,
-- workout_sessions pk + (user_id, performed_on) para el rango; set_drops por (set_id, position).
create function public.exercise_weekly_progress(p_exercise_id uuid, p_from date, p_to date)
returns table (week_start date, max_weight numeric, volume numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  with lifts as (
    select w.performed_on, s.reps, s.weight_kg
    from public.workout_sets s
    join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
    where s.exercise_id = p_exercise_id
      and w.performed_on between p_from and p_to
    union all
    select w.performed_on, d.reps, d.weight_kg
    from public.workout_sets s
    join public.workout_sessions w on w.id = s.session_id and w.user_id = s.user_id
    join public.set_drops d on d.set_id = s.id and d.user_id = s.user_id
    where s.exercise_id = p_exercise_id
      and w.performed_on between p_from and p_to
  )
  select date_trunc('week', l.performed_on)::date as week_start,
         max(l.weight_kg) as max_weight,
         sum(l.reps * l.weight_kg) as volume
  from lifts l
  group by 1
  order by 1
$$;

revoke execute on function public.exercise_weekly_progress(uuid, date, date) from public, anon;
grant execute on function public.exercise_weekly_progress(uuid, date, date) to authenticated;
