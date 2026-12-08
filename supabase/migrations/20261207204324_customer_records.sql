-- Customer profiles are a current contact record. Reservation guest_* columns
-- remain the immutable snapshot of the details supplied for each booking.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) between 2 and 160),
  email text check (email is null or length(email) <= 200),
  phone text not null check (length(trim(phone)) between 4 and 60),
  phone_key text generated always as (
    case
      when length(regexp_replace(phone, '[^0-9]', '', 'g')) >= 4
        then regexp_replace(phone, '[^0-9]', '', 'g')
      else null
    end
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index customers_phone_key_uidx
  on public.customers (phone_key)
  where phone_key is not null;

create index customers_updated_at_idx
  on public.customers (updated_at desc, id desc);

alter table public.customers enable row level security;
revoke all on public.customers from public, anon, authenticated;
grant all on public.customers to service_role;

alter table public.reservations
  add column customer_id uuid references public.customers(id) on delete set null;

create index reservations_customer_history_idx
  on public.reservations (customer_id, created_at desc, id desc)
  where customer_id is not null;

create trigger customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- Backfill one profile per normalized phone, using the latest snapshot as the
-- starting contact. The snapshots in reservations are never changed here.
with candidates as (
  select
    case
      when length(regexp_replace(guest_phone, '[^0-9]', '', 'g')) >= 4
        then regexp_replace(guest_phone, '[^0-9]', '', 'g')
      else null
    end as phone_key,
    guest_name as full_name,
    guest_email as email,
    guest_phone as phone,
    created_at,
    id
  from public.reservations
), latest_per_phone as (
  select distinct on (phone_key)
    full_name,
    email,
    phone,
    phone_key,
    min(created_at) over (partition by phone_key) as first_booking_at
  from candidates
  where phone_key is not null
  order by phone_key, created_at desc, id desc
)
insert into public.customers (full_name, email, phone, created_at)
select full_name, email, phone, first_booking_at
from latest_per_phone
on conflict (phone_key) where phone_key is not null do nothing;

update public.reservations as reservation
set customer_id = customer.id
from public.customers as customer
where reservation.customer_id is null
  and customer.phone_key = case
    when length(regexp_replace(reservation.guest_phone, '[^0-9]', '', 'g')) >= 4
      then regexp_replace(reservation.guest_phone, '[^0-9]', '', 'g')
    else null
  end;

-- Keep reservations with unusable phone numbers in the customer area too.
-- Without a reliable normalized key, each historical reservation gets its
-- own profile instead of being incorrectly merged with another person.
do $$
declare
  v_reservation record;
  v_customer_id uuid;
begin
  for v_reservation in
    select id, guest_name, guest_email, guest_phone, created_at
    from public.reservations
    where customer_id is null
  loop
    insert into public.customers (full_name, email, phone, created_at)
    values (trim(v_reservation.guest_name), nullif(trim(v_reservation.guest_email), ''), trim(v_reservation.guest_phone), v_reservation.created_at)
    returning id into v_customer_id;

    update public.reservations
    set customer_id = v_customer_id
    where id = v_reservation.id;
  end loop;
end;
$$;

create or replace function public.link_reservation_customer()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_customer_id uuid;
  v_phone_key text;
begin
  if new.customer_id is not null then
    return new;
  end if;

  v_phone_key := case
    when length(regexp_replace(trim(new.guest_phone), '[^0-9]', '', 'g')) >= 4
      then regexp_replace(trim(new.guest_phone), '[^0-9]', '', 'g')
    else null
  end;

  insert into public.customers (full_name, email, phone)
  values (
    trim(new.guest_name),
    nullif(trim(new.guest_email), ''),
    trim(new.guest_phone)
  )
  on conflict (phone_key) where phone_key is not null do nothing
  returning id into v_customer_id;

  if v_customer_id is null and v_phone_key is not null then
    select id into v_customer_id
    from public.customers
    where phone_key = v_phone_key;
  end if;

  new.customer_id := v_customer_id;
  return new;
end;
$$;

revoke all on function public.link_reservation_customer() from public, anon, authenticated;
grant execute on function public.link_reservation_customer() to service_role;

create trigger reservations_link_customer_before_insert
  before insert on public.reservations
  for each row execute function public.link_reservation_customer();

create or replace function public.admin_update_customer(
  p_customer_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.customers
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer public.customers;
  v_changed_fields text[] := array[]::text[];
begin
  if p_actor_id is null or p_actor_email is null or p_actor_role <> 'admin' then
    raise exception 'Unauthorized customer update' using errcode = '42501';
  end if;

  if p_full_name is null or length(trim(p_full_name)) < 2 or length(trim(p_full_name)) > 160
    or p_phone is null or length(trim(p_phone)) < 4 or length(trim(p_phone)) > 60
    or (p_email is not null and length(trim(p_email)) > 200) then
    raise exception 'Invalid customer details' using errcode = '22023';
  end if;

  select * into v_customer
  from public.customers
  where id = p_customer_id
  for update;

  if not found then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;

  if v_customer.full_name is distinct from trim(p_full_name) then
    v_changed_fields := array_append(v_changed_fields, 'full_name');
  end if;
  if v_customer.email is distinct from nullif(trim(p_email), '') then
    v_changed_fields := array_append(v_changed_fields, 'email');
  end if;
  if v_customer.phone is distinct from trim(p_phone) then
    v_changed_fields := array_append(v_changed_fields, 'phone');
  end if;

  if cardinality(v_changed_fields) = 0 then
    return v_customer;
  end if;

  update public.customers
  set full_name = trim(p_full_name),
      email = nullif(trim(p_email), ''),
      phone = trim(p_phone)
  where id = p_customer_id
  returning * into v_customer;

  insert into public.admin_audit_log (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, details
  ) values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'customer_updated',
    'customer', p_customer_id::text,
    jsonb_build_object('changedFields', to_jsonb(v_changed_fields))
  );

  return v_customer;
end;
$$;

revoke all on function public.admin_update_customer(uuid, text, text, text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_customer(uuid, text, text, text, uuid, text, text)
  to service_role;
