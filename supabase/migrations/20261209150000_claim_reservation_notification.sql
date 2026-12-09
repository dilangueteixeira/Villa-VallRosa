create or replace function public.claim_reservation_notification_outbox(
  p_reservation_id uuid,
  p_limit integer default 1
)
returns setof public.notification_outbox
language sql
security invoker
set search_path = ''
as $$
  with candidates as (
    select id
    from public.notification_outbox
    where reservation_id = p_reservation_id
      and attempts < 8
      and next_attempt_at <= now()
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.notification_outbox o
  set status = 'sending', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
  from candidates c
  where o.id = c.id
  returning o.*;
$$;

revoke all on function public.claim_reservation_notification_outbox(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_reservation_notification_outbox(uuid, integer) to service_role;
