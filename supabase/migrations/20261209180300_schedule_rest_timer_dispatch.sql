-- Fase 6.5: programador del aviso push (pantalla bloqueada).
--
-- Diseno: pg_cron (cada 5 s, granularidad de segundos) ejecuta private.dispatch_due_rest_timers().
-- Esa funcion solo hace una consulta barata (indice parcial) y, SI hay temporizadores vencidos, llama con
-- pg_net al Route Handler POST /api/push/dispatch de la app (Vercel), protegido por CRON_SECRET.
-- El handler reclama las filas de forma atomica (claim_due_rest_timers) y envia con la libreria web-push.
--
-- PASOS MANUALES antes de que el aviso funcione (NO se versionan: son secretos). En el SQL Editor de Supabase:
--
--   select vault.create_secret('https://TU-DOMINIO.vercel.app/api/push/dispatch', 'rest_timer_dispatch_url');
--   select vault.create_secret('<el mismo valor que CRON_SECRET en Vercel>',       'rest_timer_cron_secret');
--
-- Para cambiar un valor mas adelante: select vault.update_secret(id, 'nuevo') from vault.secrets where name = '...';
-- Usa el dominio de PRODUCCION (los despliegues de preview con "Deployment Protection" devuelven 401 a pg_net).

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create or replace function private.dispatch_due_rest_timers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  -- Sin trabajo pendiente no se hace ninguna llamada HTTP.
  if not exists (
    select 1
      from public.rest_timers
     where (status = 'pending' and fire_at <= now())
        or (status = 'sending' and claimed_at < now() - interval '60 seconds')
  ) then
    return;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'rest_timer_dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'rest_timer_cron_secret';

  if v_url is null or v_secret is null then
    raise warning 'dispatch_due_rest_timers: faltan los secretos rest_timer_dispatch_url / rest_timer_cron_secret en Vault';
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 8000
  );
end;
$$;

revoke all on function private.dispatch_due_rest_timers() from public, anon, authenticated;

-- cron.schedule con el mismo nombre actualiza el job (idempotente).
select cron.schedule('dispatch-rest-timers', '5 seconds', $$select private.dispatch_due_rest_timers()$$);

-- Cada 5 s generan historial: se purga a diario para no inflar cron.job_run_details.
select cron.schedule(
  'purge-cron-run-details',
  '17 4 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '1 day'$$
);

-- Limpieza de temporizadores terminados de mas de 7 dias.
select cron.schedule(
  'purge-old-rest-timers',
  '23 4 * * *',
  $$delete from public.rest_timers where status <> 'pending' and created_at < now() - interval '7 days'$$
);
