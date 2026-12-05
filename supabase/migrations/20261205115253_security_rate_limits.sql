create table public.api_rate_limits (
  bucket text not null check (length(bucket) between 1 and 80),
  subject_hash text not null check (subject_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (bucket, subject_hash, window_start)
);

alter table public.api_rate_limits enable row level security;
revoke all on public.api_rate_limits from public, anon, authenticated;
grant all on public.api_rate_limits to service_role;

create or replace function public.consume_api_rate_limit(
  p_subject_hash text,
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  if p_subject_hash !~ '^[0-9a-f]{64}$'
    or p_bucket is null or length(p_bucket) not between 1 and 80
    or p_limit not between 1 and 10000
    or p_window_seconds not between 1 and 86400 then
    raise exception 'Invalid rate limit parameters' using errcode = '22023';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from pg_catalog.now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.api_rate_limits as current_limit (bucket, subject_hash, window_start, request_count)
  values (p_bucket, p_subject_hash, v_window_start, 1)
  on conflict (bucket, subject_hash, window_start)
  do update set request_count = current_limit.request_count + 1
  returning request_count into v_count;

  -- Opportunistic cleanup bounds table growth without a permanent worker or cron job.
  if pg_catalog.random() < 0.01 then
    delete from public.api_rate_limits where window_start < pg_catalog.now() - interval '2 days';
  end if;

  return query select
    v_count <= p_limit,
    greatest(1, ceil(extract(epoch from (v_window_start + make_interval(secs => p_window_seconds) - pg_catalog.now())))::integer);
end;
$$;

revoke all on function public.consume_api_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, text, integer, integer) to service_role;

-- A successful public request can be safely retried after a dropped response.
alter table public.reservations add column if not exists request_key uuid;
create unique index if not exists reservations_request_key_unique
  on public.reservations (request_key) where request_key is not null;

-- Disable the pre-idempotency RPC signature. Only the new server route may
-- create public requests, and it always supplies a per-attempt request key.
revoke all on function public.create_booking_request(uuid, timestamptz, text, integer, text, text, text, text, timestamptz)
  from public, anon, authenticated, service_role;

create or replace function public.create_booking_request(
  p_room_id uuid,
  p_start_at timestamptz,
  p_stay_mode text,
  p_guest_count integer,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_guest_notes text,
  p_request_key uuid,
  p_end_at timestamptz default null
)
returns public.reservations
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_end timestamptz;
  v_room public.rooms;
  v_reservation public.reservations;
  v_email text := nullif(trim(p_guest_email), '');
  v_notes text := nullif(trim(p_guest_notes), '');
begin
  if p_request_key is null or p_room_id is null or p_start_at is null
    or p_guest_name is null or p_guest_phone is null or p_guest_count is null
    or length(trim(p_guest_name)) < 2 or length(trim(p_guest_phone)) < 4
    or p_guest_count not between 1 and 30 then
    raise exception 'Invalid booking details' using errcode = '22023';
  end if;

  if p_stay_mode = '2h' then
    if p_end_at is not null then raise exception 'Invalid stay interval' using errcode = '22023'; end if;
    v_end := p_start_at + interval '2 hours';
  elsif p_stay_mode = 'noturna' and (p_start_at at time zone 'Africa/Luanda')::time = time '22:00' then
    if p_end_at is not null then raise exception 'Invalid stay interval' using errcode = '22023'; end if;
    v_end := (((p_start_at at time zone 'Africa/Luanda')::date + 1) + time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode = '24h' and (p_start_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at is not null and (p_end_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at > p_start_at
    and (p_end_at at time zone 'Africa/Luanda')::date - (p_start_at at time zone 'Africa/Luanda')::date between 1 and 90 then
    v_end := p_end_at;
  else
    raise exception 'Invalid stay mode or check-in/check-out time' using errcode = '22023';
  end if;

  -- Serialize duplicate submissions even when they hit different serverless instances.
  perform pg_advisory_xact_lock(hashtextextended('booking-request:' || p_request_key::text, 0));
  select * into v_reservation from public.reservations where request_key = p_request_key;
  if found then
    if v_reservation.room_id = p_room_id
      and v_reservation.stay_mode = p_stay_mode
      and v_reservation.stay_period = tstzrange(p_start_at, v_end, '[)')
      and v_reservation.guest_count = p_guest_count
      and v_reservation.guest_name = trim(p_guest_name)
      and v_reservation.guest_email is not distinct from v_email
      and v_reservation.guest_phone = trim(p_guest_phone)
      and v_reservation.guest_notes is not distinct from v_notes then
      return v_reservation;
    end if;
    raise exception 'Idempotency key was already used with different booking details' using errcode = '22023';
  end if;

  if p_start_at < now() + interval '24 hours' then
    raise exception 'Invalid booking details: minimum notice is 24 hours' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_room_id::text, 0));
  update public.reservations b set status = 'expired'
    where b.room_id = p_room_id and b.status = 'pending' and b.hold_until <= now();
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status <> 'operational'
    or (v_room.capacity is not null and v_room.capacity < p_guest_count) then
    raise exception 'Room unavailable for booking' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.stay_modes where slug = p_stay_mode and is_active) then
    raise exception 'Stay mode unavailable' using errcode = '22023';
  end if;
  if exists (select 1 from public.reservations b where b.room_id = p_room_id and b.status in ('pending', 'confirmed')
      and b.stay_period && tstzrange(p_start_at, v_end, '[)'))
    or exists (select 1 from public.room_blocks x where x.room_id = p_room_id
      and x.blocked_period && tstzrange(p_start_at, v_end, '[)')) then
    raise exception 'Selected interval is no longer available' using errcode = '23P01';
  end if;

  insert into public.reservations (request_key, room_id, stay_mode, stay_period, guest_count, guest_name, guest_email, guest_phone, guest_notes)
  values (p_request_key, p_room_id, p_stay_mode, tstzrange(p_start_at, v_end, '[)'), p_guest_count,
    trim(p_guest_name), v_email, trim(p_guest_phone), v_notes)
  returning * into v_reservation;
  insert into public.reservation_audit (reservation_id, event_type, details)
    values (v_reservation.id, 'request_created', jsonb_build_object('status', 'pending'));
  return v_reservation;
end;
$$;

revoke all on function public.create_booking_request(uuid, timestamptz, text, integer, text, text, text, text, uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.create_booking_request(uuid, timestamptz, text, integer, text, text, text, text, uuid, timestamptz)
  to service_role;

-- Only administrators may cancel an already confirmed stay. The API derives
-- p_actor_role from the server-verified Supabase app_metadata claim.
revoke all on function public.admin_update_reservation(uuid, text, uuid, text)
  from public, anon, authenticated, service_role;

create or replace function public.admin_update_reservation(
  p_reservation_id uuid,
  p_next_status text,
  p_actor_id uuid,
  p_actor_role text,
  p_reason text
)
returns public.reservations
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_reservation public.reservations;
  v_room public.rooms;
  v_details jsonb;
  v_initial_room_id uuid;
begin
  if p_actor_role is null or p_actor_role not in ('admin', 'staff') or p_actor_id is null then
    raise exception 'Unauthorized reservation action' using errcode = '42501';
  end if;
  if p_next_status is null or p_next_status not in ('confirmed', 'rejected', 'cancelled') then
    raise exception 'Invalid reservation action' using errcode = '22023';
  end if;
  if p_next_status = 'cancelled' and (p_reason is null or length(trim(p_reason)) < 3 or length(trim(p_reason)) > 1000) then
    raise exception 'A cancellation reason of 3 to 1000 characters is required' using errcode = '22023';
  end if;

  select room_id into v_initial_room_id from public.reservations where id = p_reservation_id;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_initial_room_id::text, 0));
  select * into v_reservation from public.reservations where id = p_reservation_id for update;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
  if v_reservation.room_id <> v_initial_room_id then
    raise exception 'Reservation changed; retry this action' using errcode = '40001';
  end if;

  if p_next_status in ('confirmed', 'rejected') and v_reservation.status <> 'pending' then
    raise exception 'Only pending requests can be confirmed or rejected' using errcode = 'P0001';
  end if;
  if p_next_status = 'cancelled' and v_reservation.status not in ('pending', 'confirmed') then
    raise exception 'This reservation cannot be cancelled' using errcode = 'P0001';
  end if;
  if p_actor_role = 'staff' and p_next_status = 'cancelled' and v_reservation.status = 'confirmed' then
    raise exception 'Only administrators can cancel a confirmed reservation' using errcode = '42501';
  end if;

  if p_next_status = 'confirmed' then
    select * into v_room from public.rooms where id = v_reservation.room_id for update;
    if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status <> 'operational'
      or (v_room.capacity is not null and v_room.capacity < v_reservation.guest_count)
      or v_reservation.hold_until <= now()
      or exists (select 1 from public.reservations b where b.id <> v_reservation.id and b.room_id = v_reservation.room_id
        and b.status in ('pending', 'confirmed') and (b.status <> 'pending' or b.hold_until > now()) and b.stay_period && v_reservation.stay_period)
      or exists (select 1 from public.room_blocks x where x.room_id = v_reservation.room_id and x.blocked_period && v_reservation.stay_period) then
      raise exception 'Availability changed; this request cannot be confirmed' using errcode = '23P01';
    end if;
  end if;

  update public.reservations set status = p_next_status where id = p_reservation_id returning * into v_reservation;
  v_details := jsonb_build_object('status', p_next_status, 'actor_role', p_actor_role);
  if p_next_status = 'cancelled' then v_details := v_details || jsonb_build_object('reason', trim(p_reason)); end if;
  insert into public.reservation_audit (reservation_id, actor_id, event_type, details)
    values (v_reservation.id, p_actor_id, 'status_changed', v_details);
  return v_reservation;
end;
$$;

revoke all on function public.admin_update_reservation(uuid, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_reservation(uuid, text, uuid, text, text) to service_role;

-- Match reservation row-lock order to the room advisory lock used by booking
-- creation, avoiding a deadlock during simultaneous expiry/confirmation.
create or replace function public.admin_reschedule_reservation(
  p_reservation_id uuid,
  p_room_id uuid,
  p_start_at timestamptz,
  p_stay_mode text,
  p_actor_id uuid,
  p_end_at timestamptz default null
)
returns public.reservations
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_reservation public.reservations;
  v_room public.rooms;
  v_end timestamptz;
  v_initial_room_id uuid;
  v_lock_room uuid;
begin
  select room_id into v_initial_room_id from public.reservations where id = p_reservation_id;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
  if p_actor_id is null or p_room_id is null then raise exception 'Invalid reservation details' using errcode = '22023'; end if;

  -- Always acquire old/new room locks in UUID order, then lock the reservation row.
  for v_lock_room in
    select r.id from public.rooms r where r.id in (v_initial_room_id, p_room_id) order by r.id
  loop
    perform pg_advisory_xact_lock(hashtextextended(v_lock_room::text, 0));
  end loop;

  select * into v_reservation from public.reservations where id = p_reservation_id for update;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
  if v_reservation.room_id <> v_initial_room_id then
    raise exception 'Reservation changed; retry this action' using errcode = '40001';
  end if;
  if v_reservation.status not in ('pending', 'confirmed')
    or (v_reservation.status = 'pending' and v_reservation.hold_until <= now()) then
    raise exception 'This reservation cannot be rescheduled' using errcode = 'P0001';
  end if;

  if p_stay_mode = '2h' and p_end_at is null then
    v_end := p_start_at + interval '2 hours';
  elsif p_stay_mode = 'noturna' and p_end_at is null
    and (p_start_at at time zone 'Africa/Luanda')::time = time '22:00' then
    v_end := (((p_start_at at time zone 'Africa/Luanda')::date + 1) + time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode = '24h' and (p_start_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at is not null and (p_end_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at > p_start_at
    and (p_end_at at time zone 'Africa/Luanda')::date - (p_start_at at time zone 'Africa/Luanda')::date between 1 and 90 then
    v_end := p_end_at;
  else
    raise exception 'Invalid stay mode or check-in/check-out time' using errcode = '22023';
  end if;

  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status <> 'operational'
    or (v_room.capacity is not null and v_room.capacity < v_reservation.guest_count)
    or not exists (select 1 from public.stay_modes where slug = p_stay_mode and is_active)
    or exists (select 1 from public.reservations b where b.id <> p_reservation_id and b.room_id = p_room_id
      and b.status in ('pending', 'confirmed') and (b.status <> 'pending' or b.hold_until > now())
      and b.stay_period && tstzrange(p_start_at, v_end, '[)'))
    or exists (select 1 from public.room_blocks x where x.room_id = p_room_id
      and x.blocked_period && tstzrange(p_start_at, v_end, '[)')) then
    raise exception 'Availability changed; this request cannot use the selected interval' using errcode = '23P01';
  end if;

  update public.reservations set room_id = p_room_id, stay_mode = p_stay_mode,
    stay_period = tstzrange(p_start_at, v_end, '[)') where id = p_reservation_id returning * into v_reservation;
  insert into public.reservation_audit (reservation_id, actor_id, event_type, details)
    values (p_reservation_id, p_actor_id, 'booking_rescheduled',
      jsonb_build_object('room_id', p_room_id, 'stay_mode', p_stay_mode, 'stay_period', v_reservation.stay_period::text));
  return v_reservation;
end;
$$;

revoke all on function public.admin_reschedule_reservation(uuid, uuid, timestamptz, text, uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.admin_reschedule_reservation(uuid, uuid, timestamptz, text, uuid, timestamptz)
  to service_role;
