create table public.resort_settings (
  id smallint primary key default 1 check (id = 1),
  address text not null check (length(trim(address)) between 4 and 240),
  plus_code text not null check (length(trim(plus_code)) between 2 and 32),
  latitude numeric(9, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  phone text not null check (length(trim(phone)) between 8 and 32),
  phone_display text not null check (length(trim(phone_display)) between 8 and 40),
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,20}$'),
  email text not null check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  instagram_url text check (instagram_url is null or instagram_url ~* '^https://[^[:space:]]+$'),
  tiktok_url text check (tiktok_url is null or tiktok_url ~* '^https://[^[:space:]]+$'),
  facebook_url text check (facebook_url is null or facebook_url ~* '^https://[^[:space:]]+$'),
  updated_at timestamptz not null default now()
);

insert into public.resort_settings (
  id, address, plus_code, latitude, longitude, phone, phone_display, whatsapp, email,
  instagram_url, tiktok_url, facebook_url
) values (
  1,
  'Zona Industrial do Zango 2, Luanda, Angola',
  'XC78+W8',
  -9.035190,
  13.415810,
  '+244936872009',
  '+244 936 872 009',
  '244936872009',
  'resortvillavalrosa.vt@gmail.com',
  'https://www.instagram.com/villavalrosa',
  'https://www.tiktok.com/@villavalrosa',
  'https://www.facebook.com/resortvillavalrosa'
);

alter table public.resort_settings enable row level security;
revoke all on public.resort_settings from public, anon, authenticated;
grant all on public.resort_settings to service_role;

alter table public.stay_modes
  add column updated_at timestamptz not null default now();

create trigger resort_settings_updated_at
  before update on public.resort_settings
  for each row execute function public.set_updated_at();

create trigger stay_modes_updated_at
  before update on public.stay_modes
  for each row execute function public.set_updated_at();

create or replace function public.admin_update_resort_settings(
  p_address text,
  p_plus_code text,
  p_latitude numeric,
  p_longitude numeric,
  p_phone text,
  p_phone_display text,
  p_whatsapp text,
  p_email text,
  p_instagram_url text,
  p_tiktok_url text,
  p_facebook_url text,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.resort_settings
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_settings public.resort_settings;
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0
    or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized settings update' using errcode = '42501';
  end if;

  if p_address is null or length(trim(p_address)) not between 4 and 240
    or p_plus_code is null or length(trim(p_plus_code)) not between 2 and 32
    or p_latitude is null or p_latitude not between -90 and 90
    or p_longitude is null or p_longitude not between -180 and 180
    or p_phone is null or length(trim(p_phone)) not between 8 and 32
    or p_phone !~ '^[+0-9 ()-]+$'
    or p_phone_display is null or length(trim(p_phone_display)) not between 8 and 40
    or p_phone_display !~ '^[+0-9 ()-]+$'
    or p_whatsapp is null or p_whatsapp !~ '^[0-9]{8,20}$'
    or p_email is null or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or (nullif(trim(p_instagram_url), '') is not null and trim(p_instagram_url) !~* '^https://[^[:space:]]+$')
    or (nullif(trim(p_tiktok_url), '') is not null and trim(p_tiktok_url) !~* '^https://[^[:space:]]+$')
    or (nullif(trim(p_facebook_url), '') is not null and trim(p_facebook_url) !~* '^https://[^[:space:]]+$') then
    raise exception 'Invalid resort settings' using errcode = '22023';
  end if;

  update public.resort_settings
  set address = trim(p_address), plus_code = trim(p_plus_code),
      latitude = p_latitude, longitude = p_longitude,
      phone = trim(p_phone), phone_display = trim(p_phone_display),
      whatsapp = trim(p_whatsapp), email = lower(trim(p_email)),
      instagram_url = nullif(trim(p_instagram_url), ''),
      tiktok_url = nullif(trim(p_tiktok_url), ''),
      facebook_url = nullif(trim(p_facebook_url), '')
  where id = 1
  returning * into v_settings;

  if not found then raise exception 'Resort settings row not found' using errcode = 'P0002'; end if;

  insert into public.admin_audit_log (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, details
  ) values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'resort_settings_updated', 'resort_settings', '1',
    jsonb_build_object('changedFields', jsonb_build_array('address', 'plus_code', 'latitude', 'longitude', 'phone', 'phone_display', 'whatsapp', 'email', 'social_links'))
  );

  return v_settings;
end;
$$;

revoke all on function public.admin_update_resort_settings(text, text, numeric, numeric, text, text, text, text, text, text, text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_resort_settings(text, text, numeric, numeric, text, text, text, text, text, text, text, uuid, text, text)
  to service_role;

create or replace function public.admin_update_stay_mode(
  p_slug text,
  p_price_kz integer,
  p_is_active boolean,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.stay_modes
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_mode public.stay_modes;
  v_was_active boolean;
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0
    or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized stay mode update' using errcode = '42501';
  end if;
  if p_slug is null or p_slug not in ('2h', 'noturna', '24h') or p_price_kz is null or p_price_kz < 1
    or p_price_kz > 1000000000 or p_is_active is null then
    raise exception 'Invalid stay mode settings' using errcode = '22023';
  end if;
  perform slug from public.stay_modes order by slug for update;
  select is_active into v_was_active from public.stay_modes where slug = p_slug;
  if not found then raise exception 'Stay mode not found' using errcode = 'P0002'; end if;
  if v_was_active and not p_is_active and (select count(*) from public.stay_modes where is_active) <= 1 then
    raise exception 'At least one stay mode must remain active' using errcode = '22023';
  end if;

  update public.stay_modes
  set price_kz = p_price_kz, is_active = p_is_active
  where slug = p_slug
  returning * into v_mode;
  insert into public.admin_audit_log (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, details
  ) values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'stay_mode_updated', 'stay_mode', p_slug,
    jsonb_build_object('price_kz', p_price_kz, 'is_active', p_is_active)
  );
  return v_mode;
end;
$$;

revoke all on function public.admin_update_stay_mode(text, integer, boolean, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_stay_mode(text, integer, boolean, uuid, text, text)
  to service_role;
