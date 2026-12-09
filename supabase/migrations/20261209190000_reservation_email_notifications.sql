create table public.reservation_email_outbox (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  event_type text not null check (event_type in ('new_request', 'confirmed', 'rejected', 'cancelled', 'booking_changed')),
  recipient_email text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'dead')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  last_error text,
  provider_message_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index reservation_email_outbox_due_idx
  on public.reservation_email_outbox (next_attempt_at, created_at)
  where status in ('pending', 'failed', 'sending');
create index reservation_email_outbox_reservation_id_idx
  on public.reservation_email_outbox (reservation_id, created_at desc);

alter table public.reservation_email_outbox enable row level security;
revoke all on public.reservation_email_outbox from public, anon, authenticated;
grant all on public.reservation_email_outbox to service_role;

create or replace function public.queue_reservation_email_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text;
begin
  if tg_op = 'INSERT' then
    v_event := case when new.status = 'confirmed' then 'confirmed' else 'new_request' end;
  elsif new.status is distinct from old.status then
    v_event := case new.status
      when 'confirmed' then 'confirmed'
      when 'rejected' then 'rejected'
      when 'cancelled' then 'cancelled'
      else null
    end;
  elsif new.room_id is distinct from old.room_id
    or new.stay_period is distinct from old.stay_period
    or new.stay_mode is distinct from old.stay_mode then
    v_event := 'booking_changed';
  end if;

  if v_event is not null and nullif(trim(new.guest_email), '') is not null then
    insert into public.reservation_email_outbox (reservation_id, event_type, recipient_email, payload)
    select new.id, v_event, lower(trim(new.guest_email)), jsonb_build_object(
      'booking_code', new.booking_code,
      'guest_name', new.guest_name,
      'room', r.name,
      'stay_mode', new.stay_mode,
      'start_at', lower(new.stay_period),
      'end_at', upper(new.stay_period),
      'status', new.status
    )
    from public.rooms r
    where r.id = new.room_id;
  end if;
  return new;
end;
$$;

create trigger reservation_email_notification_outbox
after insert or update on public.reservations
for each row execute function public.queue_reservation_email_notification();

create or replace function public.claim_reservation_email_outbox(
  p_reservation_id uuid default null,
  p_limit integer default 10
)
returns setof public.reservation_email_outbox
language sql
security definer
set search_path = ''
as $$
  with candidates as (
    select id
    from public.reservation_email_outbox
    where attempts < 8
      and next_attempt_at <= now()
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
      and (p_reservation_id is null or reservation_id = p_reservation_id)
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  ), claimed as (
    update public.reservation_email_outbox o
    set status = 'sending', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
    from candidates c
    where o.id = c.id
    returning o.*
  )
  select * from claimed order by created_at;
$$;

revoke all on function public.claim_reservation_email_outbox(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_reservation_email_outbox(uuid, integer) to service_role;
