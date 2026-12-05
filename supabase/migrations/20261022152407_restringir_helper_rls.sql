-- Keep the project event trigger working while preventing direct REST/RPC calls.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
