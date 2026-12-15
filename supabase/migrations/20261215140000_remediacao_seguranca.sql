-- Keep the existing Auth Admin API as the user store, but serialize changes to
-- managed roles so two requests cannot both remove the final active admin.
create table if not exists public.admin_team_mutation_lock (
  lock_name text primary key check (lock_name = 'managed_users'),
  lock_token uuid,
  locked_until timestamptz not null default '-infinity'::timestamptz
);

alter table public.admin_team_mutation_lock enable row level security;
revoke all on public.admin_team_mutation_lock from public, anon, authenticated;
grant select, insert, update on public.admin_team_mutation_lock to service_role;

create or replace function public.try_acquire_admin_team_mutation_lock(p_lock_token uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_acquired boolean;
begin
  if p_lock_token is null then
    raise exception 'A lock token is required' using errcode = '22023';
  end if;

  insert into public.admin_team_mutation_lock (lock_name, lock_token, locked_until)
  values ('managed_users', p_lock_token, pg_catalog.now() + interval '120 seconds')
  on conflict (lock_name) do update
    set lock_token = excluded.lock_token,
        locked_until = excluded.locked_until
    where public.admin_team_mutation_lock.locked_until <= pg_catalog.now()
  returning true into v_acquired;

  return coalesce(v_acquired, false);
end;
$$;

create or replace function public.release_admin_team_mutation_lock(p_lock_token uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_lock_token is null then
    return false;
  end if;

  update public.admin_team_mutation_lock
  set lock_token = null,
      locked_until = '-infinity'::timestamptz
  where lock_name = 'managed_users'
    and lock_token = p_lock_token;

  return found;
end;
$$;

revoke all on function public.try_acquire_admin_team_mutation_lock(uuid) from public, anon, authenticated;
revoke all on function public.release_admin_team_mutation_lock(uuid) from public, anon, authenticated;
grant execute on function public.try_acquire_admin_team_mutation_lock(uuid) to service_role;
grant execute on function public.release_admin_team_mutation_lock(uuid) to service_role;

-- Audit events are append-only for application code. Contact logs already use
-- the same restriction; this closes UPDATE/DELETE/TRUNCATE on the other logs.
revoke update, delete, truncate on public.reservation_audit, public.admin_audit_log from service_role;
