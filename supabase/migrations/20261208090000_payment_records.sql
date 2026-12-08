create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index payment_methods_name_uidx on public.payment_methods (lower(trim(name)));
create index payment_methods_active_idx on public.payment_methods (is_active, name);

alter table public.payment_methods enable row level security;
revoke all on public.payment_methods from public, anon, authenticated;
grant all on public.payment_methods to service_role;

create trigger payment_methods_updated_at
  before update on public.payment_methods
  for each row execute function public.set_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete restrict,
  payment_method_id uuid not null references public.payment_methods(id) on delete restrict,
  payment_method_name text not null check (length(trim(payment_method_name)) between 2 and 80),
  amount_kz bigint not null check (amount_kz > 0),
  reference text check (reference is null or length(reference) <= 120),
  status text not null default 'recorded' check (status in ('recorded', 'verified', 'voided')),
  recorded_by uuid references auth.users(id) on delete set null,
  recorded_by_email text not null,
  recorded_by_role text not null check (recorded_by_role in ('admin', 'staff')),
  verified_by uuid references auth.users(id) on delete set null,
  verified_by_email text,
  verified_by_role text check (verified_by_role is null or verified_by_role in ('admin', 'staff')),
  verified_at timestamptz,
  voided_by uuid references auth.users(id) on delete set null,
  voided_by_email text,
  voided_by_role text check (voided_by_role is null or voided_by_role in ('admin', 'staff')),
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'recorded' and verified_by is null and verified_at is null and voided_by is null and voided_at is null)
    or (status = 'verified' and verified_by is not null and verified_at is not null and voided_by is null and voided_at is null)
    or (status = 'voided' and voided_by is not null and voided_at is not null and length(trim(coalesce(void_reason, ''))) between 3 and 500)
  )
);

create index payments_reservation_created_idx on public.payments (reservation_id, created_at desc, id desc);
create index payments_created_idx on public.payments (created_at desc, id desc);
create index payments_status_created_idx on public.payments (status, created_at desc);

alter table public.payments enable row level security;
revoke all on public.payments from public, anon, authenticated;
grant all on public.payments to service_role;

create trigger payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table public.payment_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  event_type text not null check (event_type in ('payment_recorded', 'payment_verified')),
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (payment_id, event_type)
);

create index payment_notification_outbox_due_idx
  on public.payment_notification_outbox (next_attempt_at)
  where status in ('pending', 'failed');

alter table public.payment_notification_outbox enable row level security;
revoke all on public.payment_notification_outbox from public, anon, authenticated;
grant all on public.payment_notification_outbox to service_role;

create or replace function public.queue_payment_notification()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_event_type text;
begin
  if tg_op = 'INSERT' and new.status = 'recorded' then
    v_event_type := 'payment_recorded';
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status and new.status = 'verified' then
    v_event_type := 'payment_verified';
  else
    return new;
  end if;

  insert into public.payment_notification_outbox (payment_id, event_type, payload)
  select new.id, v_event_type, jsonb_build_object(
    'booking_code', r.booking_code,
    'room', rm.name,
    'stay_mode', r.stay_mode,
    'start_at', lower(r.stay_period),
    'end_at', upper(r.stay_period),
    'status', new.status,
    'amount_kz', new.amount_kz,
    'payment_method', new.payment_method_name
  )
  from public.reservations r
  join public.rooms rm on rm.id = r.room_id
  where r.id = new.reservation_id
  on conflict (payment_id, event_type) do nothing;

  return new;
end;
$$;

create trigger payment_notification_outbox
  after insert or update of status on public.payments
  for each row execute function public.queue_payment_notification();

create or replace function public.claim_payment_notification_outbox(p_limit integer default 10)
returns setof public.payment_notification_outbox
language sql
security invoker
set search_path = ''
as $$
  with candidates as (
    select id
    from public.payment_notification_outbox
    where attempts < 8 and next_attempt_at <= now()
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.payment_notification_outbox o
  set status = 'sending', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
  from candidates c
  where o.id = c.id
  returning o.*;
$$;

revoke all on function public.claim_payment_notification_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_payment_notification_outbox(integer) to service_role;

create or replace function public.admin_create_payment(
  p_reservation_id uuid,
  p_amount_kz bigint,
  p_method_id uuid,
  p_reference text,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.payments
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_method public.payment_methods;
  v_payment public.payments;
  v_booking_code text;
  v_reference text := nullif(trim(p_reference), '');
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0 or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized payment entry' using errcode = '42501';
  end if;
  if p_amount_kz is null or p_amount_kz <= 0 or p_method_id is null or p_reservation_id is null
    or (v_reference is not null and (length(v_reference) > 120 or regexp_replace(v_reference, '[^0-9]', '', 'g') ~ '^[0-9]{12,19}$')) then
    raise exception 'Invalid payment details' using errcode = '22023';
  end if;

  select * into v_method from public.payment_methods where id = p_method_id and is_active for share;
  if not found then raise exception 'Active payment method not found' using errcode = 'P0002'; end if;
  select booking_code into v_booking_code from public.reservations where id = p_reservation_id;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;

  insert into public.payments (
    reservation_id, payment_method_id, payment_method_name, amount_kz, reference,
    recorded_by, recorded_by_email, recorded_by_role
  ) values (
    p_reservation_id, p_method_id, v_method.name, p_amount_kz, v_reference,
    p_actor_id, lower(trim(p_actor_email)), p_actor_role
  ) returning * into v_payment;

  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'payment_recorded', 'payment', v_payment.id::text,
    jsonb_build_object('bookingCode', v_booking_code, 'amountKz', p_amount_kz, 'method', v_method.name, 'status', 'recorded')
  );
  return v_payment;
end;
$$;

revoke all on function public.admin_create_payment(uuid, bigint, uuid, text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_create_payment(uuid, bigint, uuid, text, uuid, text, text)
  to service_role;

create or replace function public.admin_update_payment(
  p_payment_id uuid,
  p_next_status text,
  p_reason text,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.payments
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_payment public.payments;
  v_previous_status text;
  v_booking_code text;
  v_reason text := nullif(trim(p_reason), '');
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0 or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized payment update' using errcode = '42501';
  end if;
  if p_next_status is null or p_next_status not in ('verified', 'voided') then
    raise exception 'Invalid payment status' using errcode = '22023';
  end if;
  if p_next_status = 'voided' and (v_reason is null or length(v_reason) < 3 or length(v_reason) > 500) then
    raise exception 'A reason is required to void a payment' using errcode = '22023';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode = 'P0002'; end if;
  v_previous_status := v_payment.status;
  if p_next_status = 'verified' and v_payment.status = 'recorded' then
    update public.payments set
      status = 'verified', verified_by = p_actor_id, verified_by_email = lower(trim(p_actor_email)),
      verified_by_role = p_actor_role, verified_at = now()
    where id = p_payment_id returning * into v_payment;
  elsif p_next_status = 'voided' and v_payment.status in ('recorded', 'verified') then
    update public.payments set
      status = 'voided', voided_by = p_actor_id, voided_by_email = lower(trim(p_actor_email)),
      voided_by_role = p_actor_role, voided_at = now(), void_reason = v_reason
    where id = p_payment_id returning * into v_payment;
  else
    raise exception 'Payment cannot transition from % to %', v_payment.status, p_next_status using errcode = 'P0001';
  end if;

  select booking_code into v_booking_code from public.reservations where id = v_payment.reservation_id;
  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role,
    case when p_next_status = 'verified' then 'payment_verified' else 'payment_voided' end,
    'payment', v_payment.id::text,
    jsonb_build_object('bookingCode', v_booking_code, 'previousStatus', v_previous_status, 'status', p_next_status)
      || case when p_next_status = 'voided' then jsonb_build_object('reason', v_reason) else '{}'::jsonb end
  );
  return v_payment;
end;
$$;

revoke all on function public.admin_update_payment(uuid, text, text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_payment(uuid, text, text, uuid, text, text)
  to service_role;

create or replace function public.admin_update_payment_method(
  p_method_id uuid,
  p_name text,
  p_is_active boolean,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.payment_methods
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_method public.payment_methods;
  v_changed_fields text[] := array[]::text[];
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0 or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized payment method update' using errcode = '42501';
  end if;
  if p_name is null or length(trim(p_name)) < 2 or length(trim(p_name)) > 80 or p_is_active is null then
    raise exception 'Invalid payment method' using errcode = '22023';
  end if;

  select * into v_method from public.payment_methods where id = p_method_id for update;
  if not found then raise exception 'Payment method not found' using errcode = 'P0002'; end if;
  if v_method.name is distinct from trim(p_name) then v_changed_fields := array_append(v_changed_fields, 'name'); end if;
  if v_method.is_active is distinct from p_is_active then v_changed_fields := array_append(v_changed_fields, 'is_active'); end if;
  if cardinality(v_changed_fields) = 0 then return v_method; end if;

  update public.payment_methods set name = trim(p_name), is_active = p_is_active
    where id = p_method_id returning * into v_method;
  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'payment_method_updated', 'payment_method', p_method_id::text,
    jsonb_build_object('changedFields', to_jsonb(v_changed_fields), 'name', v_method.name, 'active', v_method.is_active)
  );
  return v_method;
end;
$$;

revoke all on function public.admin_update_payment_method(uuid, text, boolean, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_payment_method(uuid, text, boolean, uuid, text, text)
  to service_role;

create or replace function public.admin_create_payment_method(
  p_name text,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.payment_methods
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_method public.payment_methods;
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0 or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized payment method creation' using errcode = '42501';
  end if;
  if p_name is null or length(trim(p_name)) < 2 or length(trim(p_name)) > 80 then
    raise exception 'Invalid payment method name' using errcode = '22023';
  end if;
  insert into public.payment_methods (name) values (trim(p_name)) returning * into v_method;
  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'payment_method_created', 'payment_method', v_method.id::text,
    jsonb_build_object('name', v_method.name, 'active', true)
  );
  return v_method;
end;
$$;

revoke all on function public.admin_create_payment_method(text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_create_payment_method(text, uuid, text, text)
  to service_role;
