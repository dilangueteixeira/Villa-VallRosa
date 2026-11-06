drop index if exists public.room_blocks_room_period_idx;
create index if not exists notification_outbox_reservation_id_idx on public.notification_outbox (reservation_id);
create index if not exists reservation_audit_reservation_id_idx on public.reservation_audit (reservation_id);
create index if not exists reservation_audit_actor_id_idx on public.reservation_audit (actor_id);
create index if not exists reservations_stay_mode_idx on public.reservations (stay_mode);
create index if not exists room_blocks_created_by_idx on public.room_blocks (created_by);
