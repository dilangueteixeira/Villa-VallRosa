-- Multi-day stays: each 24-hour booking is an inclusive arrival / exclusive
-- departure interval. A new booking may start at the prior departure time.
drop function if exists public.get_available_rooms(timestamptz, text, integer);
create function public.get_available_rooms(
  p_start_at timestamptz,
  p_stay_mode text,
  p_guest_count integer,
  p_end_at timestamptz default null
)
returns table (id uuid, name text, description text, capacity integer, amenities text[], photos text[], price_kz integer, stay_start timestamptz, stay_end timestamptz)
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_end timestamptz;
  v_days integer := 1;
begin
  if p_guest_count < 1 or p_start_at <= now() then raise exception 'Invalid stay request' using errcode = '22023'; end if;
  if p_stay_mode = '2h' then v_end := p_start_at + interval '2 hours';
  elsif p_stay_mode = 'noturna' then
    if (p_start_at at time zone 'Africa/Luanda')::time <> time '22:00' then raise exception 'Overnight check-in must be 22:00' using errcode = '22023'; end if;
    v_end := (((p_start_at at time zone 'Africa/Luanda')::date + 1) + time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode = '24h' then
    if (p_start_at at time zone 'Africa/Luanda')::time <> time '12:00' or p_end_at is null
      or (p_end_at at time zone 'Africa/Luanda')::time <> time '12:00' or p_end_at <= p_start_at then
      raise exception 'Choose valid check-in and check-out dates' using errcode = '22023';
    end if;
    v_end := p_end_at;
    v_days := (p_end_at at time zone 'Africa/Luanda')::date - (p_start_at at time zone 'Africa/Luanda')::date;
    if v_days > 90 then raise exception 'Stay cannot exceed 90 days' using errcode = '22023'; end if;
  else raise exception 'Unknown stay mode' using errcode = '22023'; end if;

  return query
  select r.id, r.name, r.description, r.capacity, r.amenities, r.photos, sm.price_kz * v_days, p_start_at, v_end
  from public.rooms r cross join public.stay_modes sm
  where r.is_published and r.is_bookable and r.operational_status = 'operational'
    and sm.slug = p_stay_mode and sm.is_active
    and (r.capacity is null or r.capacity >= p_guest_count)
    and not exists (
      select 1 from public.reservations b where b.room_id = r.id and b.status in ('pending','confirmed')
        and (b.status <> 'pending' or b.hold_until > now()) and b.stay_period && tstzrange(p_start_at,v_end,'[)')
    )
    and not exists (select 1 from public.room_blocks x where x.room_id = r.id and x.blocked_period && tstzrange(p_start_at,v_end,'[)'));
end;
$$;

drop function if exists public.create_booking_request(uuid,timestamptz,text,integer,text,text,text,text);
create function public.create_booking_request(
  p_room_id uuid, p_start_at timestamptz, p_stay_mode text, p_guest_count integer,
  p_guest_name text, p_guest_email text, p_guest_phone text, p_guest_notes text default null,
  p_end_at timestamptz default null
)
returns public.reservations
language plpgsql security invoker set search_path = '' as $$
declare
  v_end timestamptz;
  v_room public.rooms;
  v_reservation public.reservations;
begin
  if length(trim(p_guest_name)) < 2 or length(trim(p_guest_phone)) < 4 or p_guest_count < 1 or p_start_at < now() + interval '24 hours' then
    raise exception 'Invalid booking details' using errcode = '22023';
  end if;
  if p_stay_mode = '2h' then v_end := p_start_at + interval '2 hours';
  elsif p_stay_mode = 'noturna' and (p_start_at at time zone 'Africa/Luanda')::time = time '22:00' then
    v_end := (((p_start_at at time zone 'Africa/Luanda')::date + 1) + time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode = '24h' and (p_start_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at is not null and (p_end_at at time zone 'Africa/Luanda')::time = time '12:00'
    and p_end_at > p_start_at and (p_end_at at time zone 'Africa/Luanda')::date - (p_start_at at time zone 'Africa/Luanda')::date <= 90 then
    v_end := p_end_at;
  else raise exception 'Invalid stay mode or check-in/check-out time' using errcode = '22023'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_room_id::text, 0));
  update public.reservations b set status = 'expired' where b.room_id = p_room_id and b.status = 'pending' and b.hold_until <= now();
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status <> 'operational'
     or (v_room.capacity is not null and v_room.capacity < p_guest_count) then raise exception 'Room unavailable for booking' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.stay_modes where slug = p_stay_mode and is_active) then raise exception 'Stay mode unavailable' using errcode = '22023'; end if;
  if exists (select 1 from public.reservations b where b.room_id = p_room_id and b.status in ('pending','confirmed') and b.stay_period && tstzrange(p_start_at,v_end,'[)'))
     or exists (select 1 from public.room_blocks x where x.room_id = p_room_id and x.blocked_period && tstzrange(p_start_at,v_end,'[)')) then
    raise exception 'Selected interval is no longer available' using errcode = '23P01';
  end if;
  insert into public.reservations (room_id,stay_mode,stay_period,guest_count,guest_name,guest_email,guest_phone,guest_notes)
  values (p_room_id,p_stay_mode,tstzrange(p_start_at,v_end,'[)'),p_guest_count,trim(p_guest_name),nullif(trim(p_guest_email),''),trim(p_guest_phone),nullif(trim(p_guest_notes),'')) returning * into v_reservation;
  insert into public.reservation_audit (reservation_id,event_type,details) values (v_reservation.id,'request_created',jsonb_build_object('status','pending'));
  return v_reservation;
end;
$$;

revoke all on function public.get_available_rooms(timestamptz,text,integer,timestamptz) from public, anon, authenticated;
grant execute on function public.get_available_rooms(timestamptz,text,integer,timestamptz) to service_role;
revoke all on function public.create_booking_request(uuid,timestamptz,text,integer,text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.create_booking_request(uuid,timestamptz,text,integer,text,text,text,text,timestamptz) to service_role;

create or replace function public.get_room_calendar(p_from date, p_to date, p_guest_count integer)
returns table (stay_date date, total_rooms integer, available_rooms integer)
language sql stable security invoker set search_path = '' as $$
  with days as (
    select g::date as d from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') g
    where p_to >= p_from and p_to <= p_from + 62
  ), bookable as (
    select r.id from public.rooms r
    where r.is_published and r.is_bookable and r.operational_status = 'operational'
      and (r.capacity is null or r.capacity >= p_guest_count)
  )
  select days.d, count(bookable.id)::integer,
    count(bookable.id) filter (where
      not exists (select 1 from public.reservations b where b.room_id = bookable.id and b.status in ('pending','confirmed')
        and (b.status <> 'pending' or b.hold_until > now())
        and b.stay_period && tstzrange((days.d + time '12:00') at time zone 'Africa/Luanda', ((days.d + 1) + time '12:00') at time zone 'Africa/Luanda','[)'))
      and not exists (select 1 from public.room_blocks x where x.room_id = bookable.id
        and x.blocked_period && tstzrange((days.d + time '12:00') at time zone 'Africa/Luanda', ((days.d + 1) + time '12:00') at time zone 'Africa/Luanda','[)'))
    )::integer
  from days cross join bookable group by days.d order by days.d;
$$;
revoke all on function public.get_room_calendar(date,date,integer) from public, anon, authenticated;
grant execute on function public.get_room_calendar(date,date,integer) to service_role;
