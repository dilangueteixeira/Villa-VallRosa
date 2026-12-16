alter table public.newsletter_subscribers
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid();

create unique index if not exists newsletter_subscribers_unsubscribe_token_unique
  on public.newsletter_subscribers (unsubscribe_token);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  request_key uuid not null unique,
  subject text not null check (length(btrim(subject)) between 2 and 160),
  body_text text not null check (length(btrim(body_text)) between 1 and 10000),
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  created_by uuid not null,
  recipient_total integer not null default 0 check (recipient_total >= 0),
  sent_count integer not null default 0 check (sent_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

create index if not exists newsletter_campaigns_recent_idx
  on public.newsletter_campaigns (created_at desc);

create table if not exists public.newsletter_campaign_deliveries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.newsletter_campaigns(id) on delete cascade,
  subscriber_id uuid not null references public.newsletter_subscribers(id) on delete restrict,
  recipient_email text not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'dead', 'unsubscribed')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  last_error text,
  provider_message_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (campaign_id, subscriber_id)
);

create index if not exists newsletter_campaign_deliveries_due_idx
  on public.newsletter_campaign_deliveries (campaign_id, next_attempt_at, created_at)
  where status in ('pending', 'failed', 'sending');

alter table public.newsletter_campaigns enable row level security;
alter table public.newsletter_campaign_deliveries enable row level security;
revoke all on public.newsletter_campaigns, public.newsletter_campaign_deliveries from public, anon, authenticated;
grant all on public.newsletter_campaigns, public.newsletter_campaign_deliveries to service_role;

create or replace function public.enqueue_newsletter_campaign(
  p_request_key uuid,
  p_subject text,
  p_body_text text,
  p_created_by uuid
)
returns table (campaign_id uuid, recipient_total integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_campaign_id uuid;
  v_total integer;
begin
  if p_request_key is null or p_created_by is null
    or p_subject is null or length(btrim(p_subject)) not between 2 and 160
    or p_body_text is null or length(btrim(p_body_text)) not between 1 and 10000 then
    raise exception 'Invalid newsletter campaign' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('newsletter-campaign:' || p_request_key::text, 0));
  select c.id, c.recipient_total into v_campaign_id, v_total
  from public.newsletter_campaigns c where c.request_key = p_request_key;
  if found then
    return query select v_campaign_id, v_total;
    return;
  end if;

  select count(*)::integer into v_total
  from public.newsletter_subscribers s
  where s.status = 'subscribed' and s.consented_at is not null;
  if v_total < 1 then raise exception 'No consented subscribers' using errcode = 'P0001'; end if;

  insert into public.newsletter_campaigns (request_key, subject, body_text, created_by, recipient_total)
  values (p_request_key, btrim(p_subject), btrim(p_body_text), p_created_by, v_total)
  returning id into v_campaign_id;

  insert into public.newsletter_campaign_deliveries (campaign_id, subscriber_id, recipient_email)
  select v_campaign_id, s.id, s.email
  from public.newsletter_subscribers s
  where s.status = 'subscribed' and s.consented_at is not null;

  return query select v_campaign_id, v_total;
end;
$$;

revoke all on function public.enqueue_newsletter_campaign(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.enqueue_newsletter_campaign(uuid, text, text, uuid) to service_role;

create or replace function public.claim_newsletter_campaign_deliveries(
  p_campaign_id uuid,
  p_limit integer default 5
)
returns table (
  delivery_id uuid,
  subscriber_id uuid,
  recipient_email text,
  unsubscribe_token uuid,
  campaign_subject text,
  campaign_body text,
  attempts integer
)
language sql
security definer
set search_path = ''
as $$
  with mark_unsubscribed as (
    update public.newsletter_campaign_deliveries d
    set status = 'unsubscribed', last_error = null
    from public.newsletter_subscribers s
    where d.subscriber_id = s.id and d.campaign_id = p_campaign_id
      and s.status <> 'subscribed' and d.status in ('pending', 'failed')
    returning d.id
  ), candidates as (
    select d.id
    from public.newsletter_campaign_deliveries d
    join public.newsletter_subscribers s on s.id = d.subscriber_id
    where d.campaign_id = p_campaign_id and s.status = 'subscribed'
      and d.attempts < 5 and d.next_attempt_at <= pg_catalog.now()
      and (d.status in ('pending', 'failed') or (d.status = 'sending' and d.next_attempt_at < pg_catalog.now()))
    order by d.created_at, d.id
    for update of d skip locked
    limit greatest(1, least(p_limit, 5))
  ), claimed as (
    update public.newsletter_campaign_deliveries d
    set status = 'sending', attempts = d.attempts + 1,
        next_attempt_at = pg_catalog.now() + interval '10 minutes'
    from candidates c where d.id = c.id
    returning d.*
  ), touched_campaign as (
    update public.newsletter_campaigns c
    set status = 'sending', started_at = coalesce(c.started_at, pg_catalog.now()), updated_at = pg_catalog.now()
    where c.id = p_campaign_id and exists (select 1 from claimed)
    returning c.id
  )
  select d.id, d.subscriber_id, d.recipient_email, s.unsubscribe_token, c.subject, c.body_text, d.attempts
  from claimed d
  join public.newsletter_subscribers s on s.id = d.subscriber_id
  join public.newsletter_campaigns c on c.id = d.campaign_id
  where exists (select 1 from touched_campaign);
$$;

revoke all on function public.claim_newsletter_campaign_deliveries(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_newsletter_campaign_deliveries(uuid, integer) to service_role;

create or replace function public.refresh_newsletter_campaign_status(p_campaign_id uuid)
returns public.newsletter_campaigns
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_campaign public.newsletter_campaigns;
  v_total integer;
  v_sent integer;
  v_failed integer;
  v_open integer;
begin
  select count(*)::integer,
    count(*) filter (where d.status = 'sent')::integer,
    count(*) filter (where d.status = 'dead')::integer,
    count(*) filter (where d.status in ('pending', 'sending', 'failed'))::integer
  into v_total, v_sent, v_failed, v_open
  from public.newsletter_campaign_deliveries d where d.campaign_id = p_campaign_id;

  update public.newsletter_campaigns c
  set recipient_total = v_total, sent_count = v_sent, failed_count = v_failed,
      status = case when v_open > 0 then 'sending' when v_failed > 0 and v_sent = 0 then 'failed' else 'sent' end,
      updated_at = pg_catalog.now(),
      completed_at = case when v_open = 0 then coalesce(c.completed_at, pg_catalog.now()) else null end
  where c.id = p_campaign_id
  returning c.* into v_campaign;
  return v_campaign;
end;
$$;

revoke all on function public.refresh_newsletter_campaign_status(uuid) from public, anon, authenticated;
grant execute on function public.refresh_newsletter_campaign_status(uuid) to service_role;
