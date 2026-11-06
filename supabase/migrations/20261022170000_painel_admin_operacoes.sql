create function public.admin_create_reservation(
  p_room_id uuid, p_start_at timestamptz, p_end_at timestamptz, p_stay_mode text,
  p_guest_count integer, p_guest_name text, p_guest_email text, p_guest_phone text,
  p_guest_notes text, p_status text, p_actor_id uuid
)
returns public.reservations
language plpgsql security invoker set search_path = '' as $$
declare
  v_end timestamptz;
  v_room public.rooms;
  v_reservation public.reservations;
begin
  if length(trim(p_guest_name)) < 2 or length(trim(p_guest_phone)) < 4 or p_guest_count < 1
    or p_status not in ('pending','confirmed') then raise exception 'Invalid manual reservation' using errcode='22023'; end if;
  if p_stay_mode='2h' then v_end:=p_start_at+interval '2 hours';
  elsif p_stay_mode='noturna' and (p_start_at at time zone 'Africa/Luanda')::time=time '22:00' then
    v_end:=(((p_start_at at time zone 'Africa/Luanda')::date+1)+time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode='24h' and (p_start_at at time zone 'Africa/Luanda')::time=time '12:00'
    and p_end_at is not null and (p_end_at at time zone 'Africa/Luanda')::time=time '12:00' and p_end_at>p_start_at
    and (p_end_at at time zone 'Africa/Luanda')::date-(p_start_at at time zone 'Africa/Luanda')::date<=90 then v_end:=p_end_at;
  else raise exception 'Invalid stay mode or check-in/check-out time' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_room_id::text,0));
  update public.reservations b set status='expired' where b.room_id=p_room_id and b.status='pending' and b.hold_until<=now();
  select * into v_room from public.rooms where id=p_room_id for update;
  if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status<>'operational'
    or (v_room.capacity is not null and v_room.capacity<p_guest_count)
    or not exists(select 1 from public.stay_modes where slug=p_stay_mode and is_active)
    or exists(select 1 from public.reservations b where b.room_id=p_room_id and b.status in ('pending','confirmed') and (b.status<>'pending' or b.hold_until>now()) and b.stay_period && tstzrange(p_start_at,v_end,'[)'))
    or exists(select 1 from public.room_blocks x where x.room_id=p_room_id and x.blocked_period && tstzrange(p_start_at,v_end,'[)')) then
    raise exception 'Room is unavailable for this interval' using errcode='23P01';
  end if;
  insert into public.reservations(room_id,stay_mode,stay_period,guest_count,guest_name,guest_email,guest_phone,guest_notes,status)
  values(p_room_id,p_stay_mode,tstzrange(p_start_at,v_end,'[)'),p_guest_count,trim(p_guest_name),nullif(trim(p_guest_email),''),trim(p_guest_phone),nullif(trim(p_guest_notes),''),p_status)
  returning * into v_reservation;
  insert into public.reservation_audit(reservation_id,actor_id,event_type,details)
  values(v_reservation.id,p_actor_id,'manual_booking_created',jsonb_build_object('status',p_status));
  return v_reservation;
end; $$;

drop function if exists public.admin_reschedule_reservation(uuid,uuid,timestamptz,text,uuid);
create function public.admin_reschedule_reservation(
  p_reservation_id uuid,p_room_id uuid,p_start_at timestamptz,p_stay_mode text,p_actor_id uuid,p_end_at timestamptz default null
)
returns public.reservations
language plpgsql security invoker set search_path = '' as $$
declare
  v_reservation public.reservations;
  v_room public.rooms;
  v_end timestamptz;
  v_lock_room uuid;
begin
  select * into v_reservation from public.reservations where id=p_reservation_id for update;
  if not found or v_reservation.status not in ('pending','confirmed') or (v_reservation.status='pending' and v_reservation.hold_until<=now()) then
    raise exception 'This reservation cannot be rescheduled' using errcode='P0001';
  end if;
  if p_stay_mode='2h' then v_end:=p_start_at+interval '2 hours';
  elsif p_stay_mode='noturna' and (p_start_at at time zone 'Africa/Luanda')::time=time '22:00' then
    v_end:=(((p_start_at at time zone 'Africa/Luanda')::date+1)+time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode='24h' and (p_start_at at time zone 'Africa/Luanda')::time=time '12:00'
    and p_end_at is not null and (p_end_at at time zone 'Africa/Luanda')::time=time '12:00' and p_end_at>p_start_at
    and (p_end_at at time zone 'Africa/Luanda')::date-(p_start_at at time zone 'Africa/Luanda')::date<=90 then v_end:=p_end_at;
  else raise exception 'Invalid stay mode or check-in/check-out time' using errcode='22023'; end if;
  for v_lock_room in select id from public.rooms where id in (v_reservation.room_id,p_room_id) order by id loop
    perform pg_advisory_xact_lock(hashtextextended(v_lock_room::text,0));
  end loop;
  select * into v_room from public.rooms where id=p_room_id for update;
  if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status<>'operational'
    or (v_room.capacity is not null and v_room.capacity<v_reservation.guest_count)
    or not exists(select 1 from public.stay_modes where slug=p_stay_mode and is_active)
    or exists(select 1 from public.reservations b where b.id<>p_reservation_id and b.room_id=p_room_id and b.status in ('pending','confirmed') and (b.status<>'pending' or b.hold_until>now()) and b.stay_period && tstzrange(p_start_at,v_end,'[)'))
    or exists(select 1 from public.room_blocks x where x.room_id=p_room_id and x.blocked_period && tstzrange(p_start_at,v_end,'[)')) then
    raise exception 'Availability changed; this request cannot use the selected interval' using errcode='23P01';
  end if;
  update public.reservations set room_id=p_room_id,stay_mode=p_stay_mode,stay_period=tstzrange(p_start_at,v_end,'[)') where id=p_reservation_id returning * into v_reservation;
  insert into public.reservation_audit(reservation_id,actor_id,event_type,details)
  values(p_reservation_id,p_actor_id,'booking_rescheduled',jsonb_build_object('room_id',p_room_id,'stay_mode',p_stay_mode,'stay_period',v_reservation.stay_period::text));
  return v_reservation;
end; $$;

revoke all on function public.admin_create_reservation(uuid,timestamptz,timestamptz,text,integer,text,text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.admin_create_reservation(uuid,timestamptz,timestamptz,text,integer,text,text,text,text,text,uuid) to service_role;
revoke all on function public.admin_reschedule_reservation(uuid,uuid,timestamptz,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.admin_reschedule_reservation(uuid,uuid,timestamptz,text,uuid,timestamptz) to service_role;
