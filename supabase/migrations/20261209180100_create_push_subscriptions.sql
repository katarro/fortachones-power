-- Fase 6.5: suscripciones Web Push del usuario (una fila por dispositivo/navegador).
-- Escritura SOLO mediante public.save_push_subscription (security definer): permite que un mismo
-- dispositivo pase de un usuario a otro (el endpoint es unico) sin abrir politicas de insert/update.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- URL del servicio push (FCM, Mozilla, Apple). Es un secreto de capacidad: no se expone a otros usuarios.
  endpoint text not null,
  p256dh text not null,
  auth_secret text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint push_subscriptions_endpoint_key unique (endpoint),
  constraint push_subscriptions_endpoint_check check (endpoint like 'https://%' and char_length(endpoint) <= 2048),
  constraint push_subscriptions_p256dh_length check (char_length(p256dh) between 1 and 256),
  constraint push_subscriptions_auth_length check (char_length(auth_secret) between 1 and 128),
  constraint push_subscriptions_user_agent_length check (user_agent is null or char_length(user_agent) <= 300)
);

comment on table public.push_subscriptions is 'Suscripciones Web Push por dispositivo. El envio lo hace el servidor (service role).';

-- Busqueda por usuario al enviar (y soporte de la FK con cascade).
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create trigger push_subscriptions_set_updated_at
  before update on public.push_subscriptions
  for each row execute function private.set_updated_at();

alter table public.push_subscriptions enable row level security;

-- RLS por operacion. Sin insert/update para authenticated: se escribe por la funcion de abajo.
create policy "push_subscriptions_select_own"
  on public.push_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- GRANT explicitos (las tablas nuevas ya no se exponen solas a la Data API).
revoke all on table public.push_subscriptions from anon, authenticated;
grant select, delete on table public.push_subscriptions to authenticated;
-- El dispatcher (route handler con la service role key) lee y elimina suscripciones caducadas (404/410).
grant select, delete on table public.push_subscriptions to service_role;

-- Alta/renovacion idempotente de la suscripcion del usuario autenticado.
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth_secret text,
  p_user_agent text default null
)
returns void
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

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth_secret, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth_secret, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth_secret = excluded.auth_secret,
        user_agent = excluded.user_agent;
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
