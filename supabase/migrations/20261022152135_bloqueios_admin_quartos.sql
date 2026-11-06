create or replace function public.admin_create_room_block(
  p_room_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_reason text,
  p_actor_id uuid
)
returns public.room_blocks
language plpgsql security invoker set search_path = '' as $$
declare
  v_block public.room_blocks;
begin
  if p_start_at <= now() or p_end_at <= p_start_at then
    raise exception 'Invalid block interval' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_room_id::text, 0));
  if not exists (select 1 from public.rooms where id = p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.reservations b where b.room_id = p_room_id and b.status in ('pending','confirmed') and (b.status <> 'pending' or b.hold_until > now()) and b.stay_period && tstzrange(p_start_at,p_end_at,'[)')) then
    raise exception 'A reservation already occupies this interval' using errcode = '23P01';
  end if;
  insert into public.room_blocks (room_id, blocked_period, reason, created_by)
  values (p_room_id, tstzrange(p_start_at,p_end_at,'[)'), nullif(trim(p_reason), ''), p_actor_id)
  returning * into v_block;
  return v_block;
end;
$$;

revoke all on function public.admin_create_room_block(uuid,timestamptz,timestamptz,text,uuid) from public, anon, authenticated;
grant execute on function public.admin_create_room_block(uuid,timestamptz,timestamptz,text,uuid) to service_role;
grant all on public.room_blocks to service_role;
