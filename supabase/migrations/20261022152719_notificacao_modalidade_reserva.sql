create or replace function public.queue_reservation_notification()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  v_event text;
begin
  if tg_op = 'INSERT' then v_event := 'new_request';
  elsif new.status is distinct from old.status then v_event := case new.status
    when 'confirmed' then 'confirmed'
    when 'rejected' then 'rejected'
    when 'cancelled' then 'cancelled'
    else null end;
  elsif new.room_id is distinct from old.room_id or new.stay_period is distinct from old.stay_period or new.stay_mode is distinct from old.stay_mode then v_event := 'booking_changed';
  else v_event := null;
  end if;
  if v_event is not null then
    insert into public.notification_outbox (reservation_id, event_type, payload)
    select new.id, v_event, jsonb_build_object(
      'booking_code', new.booking_code, 'room', r.name, 'stay_mode', new.stay_mode,
      'start_at', lower(new.stay_period), 'end_at', upper(new.stay_period), 'status', new.status,
      'panel_url', null
    ) from public.rooms r where r.id = new.room_id;
  end if;
  return new;
end;
$$;
