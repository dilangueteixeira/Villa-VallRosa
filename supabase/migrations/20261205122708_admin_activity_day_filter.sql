create function public.admin_activity_feed_by_day(
  p_day date,
  p_limit integer default 50,
  p_offset integer default 0
)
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
  where feed.created_at >= (p_day::timestamp at time zone 'Africa/Luanda')
    and feed.created_at < ((p_day + 1)::timestamp at time zone 'Africa/Luanda')
  order by feed.created_at desc, feed.event_id desc
  limit greatest(1, least(coalesce(p_limit, 50), 101))
  offset greatest(0, coalesce(p_offset, 0));
$$;

revoke all on function public.admin_activity_feed_by_day(date, integer, integer) from public, anon, authenticated;
grant execute on function public.admin_activity_feed_by_day(date, integer, integer) to service_role;
