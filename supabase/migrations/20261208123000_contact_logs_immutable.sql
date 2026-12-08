revoke update, delete, truncate on public.contact_logs from service_role;

create or replace function public.prevent_contact_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Contact logs are append-only' using errcode = '42501';
end;
$$;

revoke all on function public.prevent_contact_log_mutation() from public, anon, authenticated;
grant execute on function public.prevent_contact_log_mutation() to service_role;

create trigger contact_logs_prevent_update_or_delete
  before update or delete on public.contact_logs
  for each row execute function public.prevent_contact_log_mutation();

create trigger contact_logs_prevent_truncate
  before truncate on public.contact_logs
  for each statement execute function public.prevent_contact_log_mutation();
