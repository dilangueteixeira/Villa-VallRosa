create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'home' check (source in ('home', 'footer')),
  consent_version text not null,
  consented_at timestamptz not null,
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint newsletter_subscribers_email_normalized check (
    email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  constraint newsletter_subscribers_status_dates check (
    (status = 'subscribed' and unsubscribed_at is null)
    or (status = 'unsubscribed' and unsubscribed_at is not null)
  )
);

create index if not exists newsletter_subscribers_active_idx
  on public.newsletter_subscribers (created_at, id)
  where status = 'subscribed';

create or replace function public.newsletter_subscribers_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.newsletter_subscribers_set_updated_at() from public, anon, authenticated;
grant execute on function public.newsletter_subscribers_set_updated_at() to service_role;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_trigger
    where tgrelid = 'public.newsletter_subscribers'::regclass
      and tgname = 'newsletter_subscribers_updated_at'
      and not tgisinternal
  ) then
    execute 'create trigger newsletter_subscribers_updated_at before update on public.newsletter_subscribers for each row execute function public.newsletter_subscribers_set_updated_at()';
  end if;
end;
$$;

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from public, anon, authenticated;
grant all on public.newsletter_subscribers to service_role;
