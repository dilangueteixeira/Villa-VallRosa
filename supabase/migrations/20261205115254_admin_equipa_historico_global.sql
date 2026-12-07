create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text not null,
  actor_role text not null check (actor_role in ('admin', 'staff')),
  action text not null check (length(action) between 1 and 100),
  entity_type text not null check (length(entity_type) between 1 and 60),
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_created_at_idx
  on public.admin_audit_log (created_at desc);

create index if not exists admin_audit_log_actor_id_idx
  on public.admin_audit_log (actor_id, created_at desc);

create index if not exists admin_audit_log_entity_idx
  on public.admin_audit_log (entity_type, entity_id, created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;
grant all on public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;

create or replace function public.admin_activity_feed(p_limit integer default 50, p_offset integer default 0)
returns table (
  event_id text,
  event_type text,
  actor_id uuid,
  actor_email text,
  actor_role text,
  entity_type text,
  entity_id text,
  reservation_code text,
  details jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select feed.event_id, feed.event_type, feed.actor_id, feed.actor_email, feed.actor_role,
         feed.entity_type, feed.entity_id, feed.reservation_code, feed.details, feed.created_at
  from (
    select ('reservation:' || audit.id::text) as event_id,
           audit.event_type,
           audit.actor_id,
           auth_user.email as actor_email,
           coalesce(audit.details->>'actor_role', auth_user.raw_app_meta_data->>'role') as actor_role,
           'reservation'::text as entity_type,
           audit.reservation_id::text as entity_id,
           reservation.booking_code as reservation_code,
           audit.details,
           audit.created_at
    from public.reservation_audit as audit
    left join auth.users as auth_user on auth_user.id = audit.actor_id
    left join public.reservations as reservation on reservation.id = audit.reservation_id

    union all

    select ('admin:' || audit.id::text) as event_id,
           audit.action as event_type,
           audit.actor_id,
           audit.actor_email,
           audit.actor_role,
           audit.entity_type,
           audit.entity_id,
           null::text as reservation_code,
           audit.details,
           audit.created_at
    from public.admin_audit_log as audit
  ) as feed
  order by feed.created_at desc, feed.event_id desc
  limit greatest(1, least(coalesce(p_limit, 50), 101))
  offset greatest(0, coalesce(p_offset, 0));
$$;

revoke all on function public.admin_activity_feed(integer, integer) from public, anon, authenticated;
grant execute on function public.admin_activity_feed(integer, integer) to service_role;
