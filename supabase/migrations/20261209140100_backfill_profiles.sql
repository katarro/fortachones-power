-- Backfill idempotente: crea el perfil de los usuarios de auth.users que no tienen uno
-- (por ejemplo, registrados antes de crear el trigger on_auth_user_created).
-- Mismo calculo de display_name que private.handle_new_user(). Se puede ejecutar varias veces.

insert into public.profiles (id, display_name)
select
  u.id,
  left(
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(split_part(coalesce(u.email, ''), '@', 1)), ''),
      'Atleta'
    ),
    60
  )
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);
