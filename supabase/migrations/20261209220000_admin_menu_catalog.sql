create table public.menu_catalog (
  id smallint primary key default 1 check (id = 1),
  content jsonb not null default '[]'::jsonb check (jsonb_typeof(content) = 'array'),
  updated_at timestamptz not null default now()
);

insert into public.menu_catalog (id, content) values (1, '[]'::jsonb);

alter table public.menu_catalog enable row level security;
revoke all on public.menu_catalog from public, anon, authenticated;
grant all on public.menu_catalog to service_role;

create trigger menu_catalog_updated_at
  before update on public.menu_catalog
  for each row execute function public.set_updated_at();

create or replace function public.admin_update_menu_catalog(
  p_content jsonb,
  p_actor_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns public.menu_catalog
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_catalog public.menu_catalog;
  v_section jsonb;
  v_category jsonb;
  v_item jsonb;
  v_category_count integer;
  v_item_count integer;
begin
  if p_actor_id is null or p_actor_email is null or length(trim(p_actor_email)) = 0
    or p_actor_role is distinct from 'admin' then
    raise exception 'Unauthorized menu update' using errcode = '42501';
  end if;
  if jsonb_typeof(p_content) is distinct from 'array' then
    raise exception 'Menu must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_content) <> 2
    or (select count(distinct value->>'slug') from jsonb_array_elements(p_content)) <> 2
    or not (p_content @> '[{"slug":"restaurante"}]'::jsonb)
    or not (p_content @> '[{"slug":"bar"}]'::jsonb) then
    raise exception 'Menu must contain restaurant and bar sections' using errcode = '22023';
  end if;

  for v_section in select value from jsonb_array_elements(p_content) loop
    if jsonb_typeof(v_section) is distinct from 'object'
      or v_section->>'slug' not in ('restaurante', 'bar')
      or jsonb_typeof(v_section->'categories') is distinct from 'array' then
      raise exception 'Invalid menu section' using errcode = '22023';
    end if;
    for v_category in select value from jsonb_array_elements(v_section->'categories') loop
      if jsonb_typeof(v_category) is distinct from 'object'
        or coalesce(v_category->>'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        or length(v_category->>'slug') > 60
        or jsonb_typeof(v_category->'title') is distinct from 'object'
        or jsonb_typeof(v_category->'title'->'pt') is distinct from 'string'
        or jsonb_typeof(v_category->'title'->'en') is distinct from 'string'
        or length(trim(v_category->'title'->>'pt')) not between 1 and 120
        or length(trim(v_category->'title'->>'en')) not between 1 and 120
        or jsonb_typeof(v_category->'items') is distinct from 'array' then
        raise exception 'Invalid menu category' using errcode = '22023';
      end if;
      for v_item in select value from jsonb_array_elements(v_category->'items') loop
        if jsonb_typeof(v_item) is distinct from 'object'
          or jsonb_typeof(v_item->'name') is distinct from 'string'
          or length(trim(v_item->>'name')) not between 1 and 120
          or jsonb_typeof(v_item->'priceKz') is distinct from 'number'
          or (v_item ? 'note' and jsonb_typeof(v_item->'note') not in ('object', 'null')) then
          raise exception 'Invalid menu item' using errcode = '22023';
        end if;
        if (v_item->>'priceKz')::numeric not between 1 and 1000000000 then
          raise exception 'Invalid menu item price' using errcode = '22023';
        end if;
        if jsonb_typeof(v_item->'note') = 'object'
          and (jsonb_typeof(v_item->'note'->'pt') is distinct from 'string'
            or jsonb_typeof(v_item->'note'->'en') is distinct from 'string'
            or length(v_item->'note'->>'pt') > 2000
            or length(v_item->'note'->>'en') > 2000) then
          raise exception 'Invalid menu description' using errcode = '22023';
        end if;
      end loop;
    end loop;
  end loop;

  select count(*) into v_category_count
  from jsonb_array_elements(p_content) as section(value)
  cross join lateral jsonb_array_elements(section.value->'categories') as category(value);
  select count(*) into v_item_count
  from jsonb_array_elements(p_content) as section(value)
  cross join lateral jsonb_array_elements(section.value->'categories') as category(value)
  cross join lateral jsonb_array_elements(category.value->'items') as item(value);

  update public.menu_catalog set content = p_content where id = 1 returning * into v_catalog;
  if not found then raise exception 'Menu catalog row not found' using errcode = 'P0002'; end if;

  insert into public.admin_audit_log (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, details
  ) values (
    p_actor_id, lower(trim(p_actor_email)), p_actor_role, 'menu_catalog_updated', 'menu_catalog', '1',
    jsonb_build_object('categories', v_category_count, 'items', v_item_count)
  );

  return v_catalog;
end;
$$;

revoke all on function public.admin_update_menu_catalog(jsonb, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_menu_catalog(jsonb, uuid, text, text)
  to service_role;
