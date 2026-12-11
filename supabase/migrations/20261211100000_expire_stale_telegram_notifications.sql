-- Prevent old Telegram outbox entries from being delivered more than a day later.
-- Entries remain in the outbox for audit/history, but are no longer claimable.

alter table public.notification_outbox
  drop constraint if exists notification_outbox_status_check;
alter table public.notification_outbox
  add constraint notification_outbox_status_check
  check (status in ('pending', 'sending', 'sent', 'failed', 'expired'));

alter table public.payment_notification_outbox
  drop constraint if exists payment_notification_outbox_status_check;
alter table public.payment_notification_outbox
  add constraint payment_notification_outbox_status_check
  check (status in ('pending', 'sending', 'sent', 'failed', 'expired'));

create or replace function public.claim_notification_outbox(p_limit integer default 10)
returns setof public.notification_outbox
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.notification_outbox
  set status = 'expired',
      last_error = coalesce(last_error, 'expired: notification older than 24 hours')
  where status in ('pending', 'failed', 'sending')
    and created_at < now() - interval '24 hours';

  return query
  with candidates as (
    select id
    from public.notification_outbox
    where attempts < 8
      and next_attempt_at <= now()
      and created_at >= now() - interval '24 hours'
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.notification_outbox o
  set status = 'sending',
      attempts = o.attempts + 1,
      next_attempt_at = now() + interval '10 minutes'
  from candidates c
  where o.id = c.id
  returning o.*;
end;
$$;

create or replace function public.claim_reservation_notification_outbox(
  p_reservation_id uuid,
  p_limit integer default 1
)
returns setof public.notification_outbox
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.notification_outbox
  set status = 'expired',
      last_error = coalesce(last_error, 'expired: notification older than 24 hours')
  where status in ('pending', 'failed', 'sending')
    and created_at < now() - interval '24 hours';

  return query
  with candidates as (
    select id
    from public.notification_outbox
    where reservation_id = p_reservation_id
      and attempts < 8
      and next_attempt_at <= now()
      and created_at >= now() - interval '24 hours'
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.notification_outbox o
  set status = 'sending',
      attempts = o.attempts + 1,
      next_attempt_at = now() + interval '10 minutes'
  from candidates c
  where o.id = c.id
  returning o.*;
end;
$$;

create or replace function public.claim_payment_notification_outbox(p_limit integer default 10)
returns setof public.payment_notification_outbox
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.payment_notification_outbox
  set status = 'expired',
      last_error = coalesce(last_error, 'expired: notification older than 24 hours')
  where status in ('pending', 'failed', 'sending')
    and created_at < now() - interval '24 hours';

  return query
  with candidates as (
    select id
    from public.payment_notification_outbox
    where attempts < 8
      and next_attempt_at <= now()
      and created_at >= now() - interval '24 hours'
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.payment_notification_outbox o
  set status = 'sending',
      attempts = o.attempts + 1,
      next_attempt_at = now() + interval '10 minutes'
  from candidates c
  where o.id = c.id
  returning o.*;
end;
$$;

revoke all on function public.claim_notification_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_notification_outbox(integer) to service_role;
revoke all on function public.claim_reservation_notification_outbox(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_reservation_notification_outbox(uuid, integer) to service_role;
revoke all on function public.claim_payment_notification_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_payment_notification_outbox(integer) to service_role;
