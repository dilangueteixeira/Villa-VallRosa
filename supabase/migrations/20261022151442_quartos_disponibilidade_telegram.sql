create extension if not exists btree_gist with schema extensions;

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  capacity integer check (capacity is null or capacity > 0),
  operational_status text not null default 'in_preparation'
    check (operational_status in ('operational', 'in_preparation', 'maintenance')),
  is_published boolean not null default false,
  is_bookable boolean not null default false,
  photos text[] not null default '{}',
  amenities text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_bookable or operational_status = 'operational')
);

create table public.stay_modes (
  slug text primary key check (slug in ('2h', 'noturna', '24h')),
  name text not null,
  price_kz integer not null check (price_kz >= 0),
  is_active boolean not null default true
);

insert into public.stay_modes (slug, name, price_kz) values
  ('2h', 'Estadia de 2 horas', 8000),
  ('noturna', 'Estadia noturna', 20000),
  ('24h', 'Estadia de 24 horas', 25000);

insert into public.rooms (name, description, operational_status, is_published, is_bookable)
select 'Quarto ' || n,
       null,
       case when n <= 2 then 'operational' else 'in_preparation' end,
       true,
       n <= 2
from generate_series(1, 6) as n;

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  room_id uuid not null references public.rooms(id),
  stay_mode text not null references public.stay_modes(slug),
  stay_period tstzrange not null,
  guest_count integer not null check (guest_count > 0),
  guest_name text not null,
  guest_email text,
  guest_phone text not null,
  guest_notes text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'rejected', 'cancelled', 'expired')),
  hold_until timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not isempty(stay_period) and lower_inc(stay_period) and not upper_inc(stay_period)),
  exclude using gist (room_id with =, stay_period with &&)
    where (status in ('pending', 'confirmed'))
);

create table public.room_blocks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id),
  blocked_period tstzrange not null,
  reason text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (not isempty(blocked_period) and lower_inc(blocked_period) and not upper_inc(blocked_period)),
  exclude using gist (room_id with =, blocked_period with &&)
);

create table public.reservation_audit (
  id bigint generated always as identity primary key,
  reservation_id uuid not null references public.reservations(id),
  actor_id uuid references auth.users(id),
  event_type text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id),
  event_type text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index reservations_room_period_idx on public.reservations using gist (room_id, stay_period);
create index room_blocks_room_period_idx on public.room_blocks using gist (room_id, blocked_period);
create index notification_outbox_due_idx on public.notification_outbox (next_attempt_at) where status in ('pending', 'failed');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger rooms_updated_at before update on public.rooms
for each row execute function public.set_updated_at();
create trigger reservations_updated_at before update on public.reservations
for each row execute function public.set_updated_at();

create or replace function public.get_available_rooms(
  p_start_at timestamptz,
  p_stay_mode text,
  p_guest_count integer
)
returns table (id uuid, name text, description text, capacity integer, amenities text[], photos text[], price_kz integer, stay_start timestamptz, stay_end timestamptz)
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_end timestamptz;
begin
  if p_guest_count < 1 or p_start_at <= now() then
    raise exception 'Invalid stay request' using errcode = '22023';
  end if;
  if p_stay_mode = '2h' then v_end := p_start_at + interval '2 hours';
  elsif p_stay_mode = 'noturna' then
    if (p_start_at at time zone 'Africa/Luanda')::time <> time '22:00' then raise exception 'Overnight check-in must be 22:00' using errcode = '22023'; end if;
    v_end := (((p_start_at at time zone 'Africa/Luanda')::date + 1) + time '08:00') at time zone 'Africa/Luanda';
  elsif p_stay_mode = '24h' then
    if (p_start_at at time zone 'Africa/Luanda')::time <> time '12:00' then raise exception '24-hour check-in must be 12:00' using errcode = '22023'; end if;
    v_end := p_start_at + interval '24 hours';
  else raise exception 'Unknown stay mode' using errcode = '22023';
  end if;

  return query
  select r.id, r.name, r.description, r.capacity, r.amenities, r.photos, sm.price_kz, p_start_at, v_end
  from public.rooms r cross join public.stay_modes sm
  where r.is_published and r.is_bookable and r.operational_status = 'operational'
    and sm.slug = p_stay_mode and sm.is_active
    and (r.capacity is null or r.capacity >= p_guest_count)
    and not exists (
      select 1 from public.reservations b
      where b.room_id = r.id and b.status in ('pending', 'confirmed')
        and (b.status <> 'pending' or b.hold_until > now())
        and b.stay_period && tstzrange(p_start_at, v_end, '[)')
    )
    and not exists (
      select 1 from public.room_blocks x
      where x.room_id = r.id and x.blocked_period && tstzrange(p_start_at, v_end, '[)')
    );
end;
$$;

create or replace function public.create_booking_request(
  p_room_id uuid,
  p_start_at timestamptz,
  p_stay_mode text,
  p_guest_count integer,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_guest_notes text default null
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
  elsif p_stay_mode = '24h' and (p_start_at at time zone 'Africa/Luanda')::time = time '12:00' then v_end := p_start_at + interval '24 hours';
  else raise exception 'Invalid stay mode or check-in time' using errcode = '22023';
  end if;

  -- Lock one room across all serverless writers while checking bookings and admin blocks.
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
  if exists (select 1 from public.reservations b where b.room_id = p_room_id and b.status in ('pending','confirmed') and b.stay_period && tstzrange(p_start_at,v_end,'[)'))
     or exists (select 1 from public.room_blocks x where x.room_id = p_room_id and x.blocked_period && tstzrange(p_start_at,v_end,'[)')) then
    raise exception 'Selected interval is no longer available' using errcode = '23P01';
  end if;

  insert into public.reservations (room_id, stay_mode, stay_period, guest_count, guest_name, guest_email, guest_phone, guest_notes)
  values (p_room_id, p_stay_mode, tstzrange(p_start_at, v_end, '[)'), p_guest_count, trim(p_guest_name), nullif(trim(p_guest_email), ''), trim(p_guest_phone), nullif(trim(p_guest_notes), ''))
  returning * into v_reservation;
  insert into public.reservation_audit (reservation_id, event_type, details)
    values (v_reservation.id, 'request_created', jsonb_build_object('status', 'pending'));
  return v_reservation;
end;
$$;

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

create trigger reservation_notification_outbox
after insert or update on public.reservations
for each row execute function public.queue_reservation_notification();

create or replace function public.claim_notification_outbox(p_limit integer default 10)
returns setof public.notification_outbox
language sql security invoker set search_path = '' as $$
  with candidates as (
    select id from public.notification_outbox
    where attempts < 8 and next_attempt_at <= now()
      and (status in ('pending', 'failed') or (status = 'sending' and next_attempt_at < now()))
    order by created_at
    for update skip locked
    limit greatest(1, least(p_limit, 25))
  )
  update public.notification_outbox o
  set status = 'sending', attempts = o.attempts + 1, next_attempt_at = now() + interval '10 minutes'
  from candidates c where o.id = c.id
  returning o.*;
$$;

alter table public.rooms enable row level security;
alter table public.stay_modes enable row level security;
alter table public.reservations enable row level security;
alter table public.room_blocks enable row level security;
alter table public.reservation_audit enable row level security;
alter table public.notification_outbox enable row level security;

grant select on public.rooms, public.stay_modes to anon, authenticated;
create policy "Published rooms are public" on public.rooms for select to anon, authenticated using (is_published);
create policy "Active stay modes are public" on public.stay_modes for select to anon, authenticated using (is_active);

revoke all on public.reservations, public.room_blocks, public.reservation_audit, public.notification_outbox from anon, authenticated;
revoke all on function public.create_booking_request(uuid,timestamptz,text,integer,text,text,text,text) from public, anon, authenticated;
revoke all on function public.get_available_rooms(timestamptz,text,integer) from public, anon, authenticated;
grant execute on function public.create_booking_request(uuid,timestamptz,text,integer,text,text,text,text) to service_role;
grant execute on function public.get_available_rooms(timestamptz,text,integer) to service_role;
revoke all on function public.claim_notification_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_notification_outbox(integer) to service_role;
grant all on public.reservations, public.room_blocks, public.reservation_audit, public.notification_outbox to service_role;
