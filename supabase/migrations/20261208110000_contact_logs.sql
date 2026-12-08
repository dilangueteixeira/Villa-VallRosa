create table public.contact_logs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete restrict,
  reservation_id uuid references public.reservations(id) on delete restrict,
  channel text not null check (channel in ('phone', 'whatsapp', 'email', 'in_person', 'other')),
  direction text not null check (direction in ('incoming', 'outgoing', 'internal')),
  subject text check (subject is null or length(subject) <= 160),
  note text not null check (length(trim(note)) between 1 and 4000),
  occurred_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_by_email text not null,
  created_by_role text not null check (created_by_role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  check (customer_id is not null or reservation_id is not null)
);

create index contact_logs_occurred_idx on public.contact_logs (occurred_at desc, id desc);
create index contact_logs_customer_idx on public.contact_logs (customer_id, occurred_at desc, id desc) where customer_id is not null;
create index contact_logs_reservation_idx on public.contact_logs (reservation_id, occurred_at desc, id desc) where reservation_id is not null;

alter table public.contact_logs enable row level security;
revoke all on public.contact_logs from public, anon, authenticated;
grant select, insert on public.contact_logs to service_role;

create or replace function public.admin_create_contact_log(
  p_customer_id uuid,
  p_reservation_id uuid,
  p_channel text,
  p_direction text,
  p_subject text,
  p_note text,
  p_occurred_at timestamptz,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.contact_logs
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer_id uuid := p_customer_id;
  v_booking_code text;
  v_log public.contact_logs;
  v_subject text := nullif(trim(p_subject), '');
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0
    or p_actor_role is null or p_actor_role not in ('admin', 'staff') then
    raise exception 'Unauthorized contact log' using errcode = '42501';
  end if;
  if (p_customer_id is null and p_reservation_id is null)
    or p_channel is null or p_channel not in ('phone', 'whatsapp', 'email', 'in_person', 'other')
    or p_direction is null or p_direction not in ('incoming', 'outgoing', 'internal')
    or (v_subject is not null and length(v_subject) > 160)
    or p_note is null or length(trim(p_note)) not between 1 and 4000
    or p_occurred_at is null or p_occurred_at > now() + interval '5 minutes' then
    raise exception 'Invalid contact log details' using errcode = '22023';
  end if;

  if p_reservation_id is not null then
    select reservation.customer_id, reservation.booking_code
      into v_customer_id, v_booking_code
    from public.reservations as reservation
    where reservation.id = p_reservation_id;
    if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
    if p_customer_id is not null and p_customer_id is distinct from v_customer_id then
      raise exception 'Customer does not match reservation' using errcode = '22023';
    end if;
  elsif p_customer_id is not null then
    perform 1 from public.customers where id = p_customer_id;
    if not found then raise exception 'Customer not found' using errcode = 'P0002'; end if;
  end if;

  insert into public.contact_logs (
    customer_id, reservation_id, channel, direction, subject, note, occurred_at,
    created_by, created_by_email, created_by_role
  ) values (
    v_customer_id, p_reservation_id, p_channel, p_direction, v_subject, trim(p_note), p_occurred_at,
    p_actor_id, lower(trim(p_actor_email)), p_actor_role
  ) returning * into v_log;

  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, entity_type, entity_id, details)
  values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'contact_logged', 'contact', v_log.id::text,
    jsonb_build_object('channel', p_channel, 'direction', p_direction, 'bookingCode', v_booking_code, 'customerId', v_customer_id)
  );

  return v_log;
end;
$$;

revoke all on function public.admin_create_contact_log(uuid, uuid, text, text, text, text, timestamptz, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_create_contact_log(uuid, uuid, text, text, text, text, timestamptz, uuid, text, text)
  to service_role;
