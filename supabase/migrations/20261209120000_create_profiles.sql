-- Fase 1: tabla de perfiles (1:1 con auth.users).
-- El perfil lo crea un trigger (ver siguiente migracion); el usuario solo lee y edita el suyo.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Mantiene updated_at. Se reutilizara en las demas tablas.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  weight_step_kg numeric(4, 2) not null default 2.5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 60),
  constraint profiles_weight_step_positive check (weight_step_kg > 0)
);

comment on table public.profiles is 'Perfil de la app, 1:1 con auth.users. Se crea por trigger al registrarse.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;

-- RLS por operacion. Sin insert (lo hace el trigger) ni delete (cascade desde auth.users).
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- GRANT explicitos (las tablas nuevas ya no se exponen solas a la Data API).
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, weight_step_kg) on table public.profiles to authenticated;
