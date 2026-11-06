drop function if exists public.admin_update_reservation(uuid, text, uuid);

create or replace function public.admin_update_reservation(
  p_reservation_id uuid,
  p_next_status text,
  p_actor_id uuid,
  p_reason text
)
returns public.reservations
language plpgsql security invoker set search_path = '' as $$
declare
  v_reservation public.reservations;
  v_room public.rooms;
  v_details jsonb;
begin
  if p_next_status not in ('confirmed', 'rejected', 'cancelled') then
    raise exception 'Invalid reservation action' using errcode = '22023';
  end if;
  if p_next_status = 'cancelled' and (p_reason is null or length(trim(p_reason)) < 3 or length(trim(p_reason)) > 1000) then
    raise exception 'A cancellation reason of 3 to 1000 characters is required' using errcode = '22023';
  end if;
  select * into v_reservation from public.reservations where id = p_reservation_id for update;
  if not found then raise exception 'Reservation not found' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_reservation.room_id::text, 0));
  if p_next_status in ('confirmed', 'rejected') and v_reservation.status <> 'pending' then
    raise exception 'Only pending requests can be confirmed or rejected' using errcode = 'P0001';
  end if;
  if p_next_status = 'cancelled' and v_reservation.status not in ('pending', 'confirmed') then
    raise exception 'This reservation cannot be cancelled' using errcode = 'P0001';
  end if;
  if p_next_status = 'confirmed' then
    select * into v_room from public.rooms where id = v_reservation.room_id for update;
    if not found or not v_room.is_published or not v_room.is_bookable or v_room.operational_status <> 'operational'
      or (v_room.capacity is not null and v_room.capacity < v_reservation.guest_count)
      or v_reservation.hold_until <= now()
      or exists (select 1 from public.reservations b where b.id <> v_reservation.id and b.room_id = v_reservation.room_id and b.status in ('pending','confirmed') and (b.status <> 'pending' or b.hold_until > now()) and b.stay_period && v_reservation.stay_period)
      or exists (select 1 from public.room_blocks x where x.room_id = v_reservation.room_id and x.blocked_period && v_reservation.stay_period) then
      raise exception 'Availability changed; this request cannot be confirmed' using errcode = '23P01';
    end if;
  end if;
  update public.reservations set status = p_next_status where id = p_reservation_id returning * into v_reservation;
  v_details := jsonb_build_object('status', p_next_status);
  if p_next_status = 'cancelled' then
    v_details := v_details || jsonb_build_object('reason', trim(p_reason));
  end if;
  insert into public.reservation_audit (reservation_id, actor_id, event_type, details)
  values (v_reservation.id, p_actor_id, 'status_changed', v_details);
  return v_reservation;
end;
$$;

revoke all on function public.admin_update_reservation(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_reservation(uuid, text, uuid, text) to service_role;
