-- Fase 6.5: temporizadores de descanso programados en el servidor.
-- Una fila por cronometro iniciado; el dispatcher (cron + route handler) envia el push cuando vence fire_at.
-- Estados: pending -> sending -> sent | failed ; pending -> cancelled ; pending/sending -> expired.
-- Idempotencia: claim_due_rest_timers cambia pending -> sending de forma atomica (for update skip locked),
-- asi dos ejecuciones simultaneas del dispatcher nunca toman el mismo temporizador.

create table public.rest_timers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  session_id uuid,
  duration_seconds integer not null,
  fire_at timestamptz not null,
  status text not null default 'pending',
  attempts smallint not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint rest_timers_duration_range check (duration_seconds between 5 and 3600),
  constraint rest_timers_status_check check (status in ('pending', 'sending', 'sent', 'cancelled', 'expired', 'failed')),
  -- Solo se anula session_id (no user_id) si se borra la sesion.
  constraint rest_timers_session_fk foreign key (session_id, user_id)
    references public.workout_sessions (id, user_id) on delete set null (session_id)
);

comment on table public.rest_timers is 'Cronometros de descanso con aviso push programado (fire_at). Los crea start_rest_timer.';

-- Un solo temporizador pendiente por usuario (iniciar otro cancela el anterior).
create unique index rest_timers_one_pending_per_user_idx
  on public.rest_timers (user_id)
  where status = 'pending';

-- Lo que consulta el dispatcher cada pocos segundos: solo filas vivas, ordenadas por vencimiento.
create index rest_timers_due_idx
  on public.rest_timers (fire_at)
  where status in ('pending', 'sending');

-- Soporta la FK a workout_sessions (set null al borrar la sesion).
create index rest_timers_session_idx
  on public.rest_timers (session_id, user_id)
  where session_id is not null;

create trigger rest_timers_set_updated_at
  before update on public.rest_timers
  for each row execute function private.set_updated_at();

alter table public.rest_timers enable row level security;

-- RLS por operacion. Sin insert (solo start_rest_timer, que fija fire_at con el reloj del servidor)
-- ni delete (las filas viejas las limpia el dispatcher / cascade).
create policy "rest_timers_select_own"
  on public.rest_timers for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- El usuario solo puede cancelar su temporizador pendiente.
create policy "rest_timers_cancel_own"
  on public.rest_timers for update
  to authenticated
  using ((select auth.uid()) = user_id and status = 'pending')
  with check ((select auth.uid()) = user_id and status = 'cancelled');

revoke all on table public.rest_timers from anon, authenticated;
grant select on table public.rest_timers to authenticated;
grant update (status) on table public.rest_timers to authenticated;
grant select, update, delete on table public.rest_timers to service_role;

-- ---------------------------------------------------------------------------
-- start_rest_timer: cancela el pendiente anterior y programa el nuevo (atomico).
-- security definer porque el usuario no tiene insert; valida auth.uid() y el rango.
-- fire_at = now() + duracion + 2 s de gracia: el cliente en primer plano cancela al llegar a 0
-- antes de que el push salga (evita doble alarma).
-- ---------------------------------------------------------------------------
create or replace function public.start_rest_timer(
  p_duration_seconds integer,
  p_session_id uuid default null
)
returns table (timer_id uuid, timer_fire_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_duration_seconds is null or p_duration_seconds not between 5 and 3600 then
    raise exception 'invalid_duration' using errcode = '22023';
  end if;

  update public.rest_timers
     set status = 'cancelled'
   where user_id = v_uid and status = 'pending';

  return query
  insert into public.rest_timers (user_id, session_id, duration_seconds, fire_at)
  values (v_uid, p_session_id, p_duration_seconds, now() + make_interval(secs => p_duration_seconds) + interval '2 seconds')
  returning id, fire_at;
end;
$$;

revoke execute on function public.start_rest_timer(integer, uuid) from public, anon, authenticated;
grant execute on function public.start_rest_timer(integer, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- claim_due_rest_timers: SOLO service_role. Devuelve y marca 'sending' los vencidos.
-- ---------------------------------------------------------------------------
create or replace function public.claim_due_rest_timers(p_limit integer default 25)
returns table (timer_id uuid, timer_user_id uuid, timer_session_id uuid, timer_attempts smallint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Un aviso con mas de 10 minutos de retraso ya no sirve.
  update public.rest_timers
     set status = 'expired'
   where status in ('pending', 'sending') and fire_at < now() - interval '10 minutes';

  -- Reclamos abandonados (el dispatcher murio a mitad): reintentar si no hay otro pendiente del usuario.
  update public.rest_timers t
     set status = case
           when t.attempts < 3
            and not exists (select 1 from public.rest_timers p where p.user_id = t.user_id and p.status = 'pending')
           then 'pending'
           else 'failed'
         end
   where t.status = 'sending' and t.claimed_at < now() - interval '60 seconds';

  return query
  with due as (
    select d.id
      from public.rest_timers d
     where d.status = 'pending' and d.fire_at <= now()
     order by d.fire_at
     limit greatest(p_limit, 1)
     for update skip locked
  )
  update public.rest_timers t
     set status = 'sending', claimed_at = now(), attempts = t.attempts + 1
    from due
   where t.id = due.id
  returning t.id, t.user_id, t.session_id, t.attempts;
end;
$$;

revoke execute on function public.claim_due_rest_timers(integer) from public, anon, authenticated;
grant execute on function public.claim_due_rest_timers(integer) to service_role;

-- ---------------------------------------------------------------------------
-- complete_rest_timer: SOLO service_role. outcome: sent | failed | retry.
-- ---------------------------------------------------------------------------
create or replace function public.complete_rest_timer(p_id uuid, p_outcome text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_outcome = 'sent' then
    update public.rest_timers set status = 'sent', sent_at = now() where id = p_id and status = 'sending';
  elsif p_outcome = 'failed' then
    update public.rest_timers set status = 'failed' where id = p_id and status = 'sending';
  elsif p_outcome = 'retry' then
    update public.rest_timers t
       set status = case
             when t.attempts < 3
              and t.fire_at > now() - interval '2 minutes'
              and not exists (select 1 from public.rest_timers p where p.user_id = t.user_id and p.status = 'pending')
             then 'pending'
             else 'failed'
           end
     where t.id = p_id and t.status = 'sending';
  else
    raise exception 'invalid_outcome' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.complete_rest_timer(uuid, text) from public, anon, authenticated;
grant execute on function public.complete_rest_timer(uuid, text) to service_role;
