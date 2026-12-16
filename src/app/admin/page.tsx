"use client";

import { Fragment, useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import TeamSection from "./team-section";
import ActivitySection from "./activity-section";
import ExportsSection from "./exports-section";
import NewsletterSection from "./newsletter-section";
import CustomersSection from "./customers-section";
import PaymentsSection from "./payments-section";
import SettingsSection from "./settings-section";
import MenuSectionAdmin from "./menu-section";

type Room = { id: string; name: string; description: string | null; capacity: number | null; operational_status: "operational" | "in_preparation" | "maintenance"; is_published: boolean; is_bookable: boolean; amenities: string[]; photos: string[] };
type Reservation = { id: string; booking_code: string; room_id: string; stay_mode: string; stay_period: string; guest_count: number; guest_name: string; guest_email: string | null; guest_phone: string; guest_notes: string | null; status: string; hold_until: string; created_at: string; rooms?: { name: string } | null };
type RoomBlock = { id: string; room_id: string; blocked_period: string; reason: string | null; created_at: string; rooms?: { name: string } | null };
type Overview = { pending: number; occupiedToday: number; upcoming: number; bookableRooms: number; telegramConfigured: boolean; paymentsConfigured: boolean };
type AuditEvent = { id: number; event_type: string; details: Record<string, unknown>; actor_id: string | null; created_at: string };
type Section = "overview" | "reservations" | "calendar" | "rooms" | "menu" | "customers" | "payments" | "team" | "activity" | "exports" | "newsletter" | "settings";
const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authBypassed, setAuthBypassed] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [role, setRole] = useState<"admin" | "staff">("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [blocks, setBlocks] = useState<RoomBlock[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [reservationTotal, setReservationTotal] = useState(0);
  const [reservationPage, setReservationPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");
  const [sort, setSort] = useState("created_at");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [selectedReservationId, setSelectedReservationId] = useState("");
  const [linkedReservation, setLinkedReservation] = useState<Reservation | null>(null);
  const [focusPaymentId, setFocusPaymentId] = useState("");
  const [editingRoomId, setEditingRoomId] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [calendarDays, setCalendarDays] = useState<{ stay_date: string; total_rooms: number; available_rooms: number }[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [cancelFormReservationId, setCancelFormReservationId] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [blockRoom, setBlockRoom] = useState("");
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const selectedReservation = useMemo(() => reservations.find((item) => item.id === selectedReservationId) ?? (linkedReservation?.id === selectedReservationId ? linkedReservation : null), [reservations, selectedReservationId, linkedReservation]);
  const cancellationReason = auditEvents.find((event) => typeof event.details?.reason === "string")?.details.reason;

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (active && response.ok) {
          setRole(data.role === "staff" ? "staff" : "admin");
          if (data.role === "staff") setSection("reservations");
          setAuthBypassed(data.authBypassed === true);
          setCanWrite(data.canWrite === true);
          setAuthenticated(true); setEmail(data.email ?? "");
        }
      })
      .catch(() => undefined)
      .finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; };
  }, []);

  const load = useCallback(async () => {
    if (role !== "admin") return;
    const [roomResponse, blockResponse, overviewResponse] = await Promise.all([fetch("/api/admin/rooms", { cache: "no-store" }), fetch("/api/admin/blocks", { cache: "no-store" }), fetch("/api/admin/overview", { cache: "no-store" })]);
    const roomData = await roomResponse.json(); const blockData = await blockResponse.json(); const overviewData = await overviewResponse.json();
    if (!roomResponse.ok || !blockResponse.ok || !overviewResponse.ok) throw new Error(roomData.error ?? blockData.error ?? overviewData.error ?? "Admin access required");
    setRooms(roomData.rooms); setBlocks(blockData.blocks); setOverview(overviewData);
  }, [role]);

  const loadReservations = useCallback(async () => {
    const params = new URLSearchParams({ page: String(reservationPage), sort, direction });
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (roomFilter) params.set("room", roomFilter);
    if (modeFilter) params.set("mode", modeFilter);
    if (fromFilter) params.set("from", fromFilter);
    if (toFilter) params.set("to", toFilter);
    const response = await fetch(`/api/admin/reservations?${params}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not load reservations");
    setReservations(data.reservations); setReservationTotal(data.total);
  }, [reservationPage, search, statusFilter, roomFilter, modeFilter, fromFilter, toFilter, sort, direction]);

  useEffect(() => { if (authenticated) void load().catch((error) => { setMessage(error instanceof Error ? error.message : "Could not load admin data"); if (/unauthorized/i.test(String(error))) setAuthenticated(false); }); }, [load, authenticated]);
  useEffect(() => {
    if (!authenticated) return;
    const timer = setTimeout(() => { void loadReservations().catch((error) => { setMessage(error instanceof Error ? error.message : "Could not load reservations"); if (/unauthorized/i.test(String(error))) setAuthenticated(false); }); }, search.trim() ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadReservations, authenticated, search]);
  useEffect(() => {
    if (!authenticated) return;
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get("payment");
    if (role === "admin" && paymentId && /^[0-9a-f-]{36}$/i.test(paymentId)) {
      setSection("payments"); setFocusPaymentId(paymentId);
      return;
    }
    const id = params.get("reservation");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    setSection("reservations"); setSelectedReservationId(id);
    void fetch(`/api/admin/reservations?id=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (response.ok && data.reservations?.[0]) setLinkedReservation(data.reservations[0]); })
      .catch(() => {});
  }, [authenticated, role]);

  useEffect(() => { setReservationPage(1); }, [search, statusFilter, roomFilter, modeFilter, fromFilter, toFilter]);

  useEffect(() => {
    if (section !== "calendar") return;
    const from = luandaDate(new Date()); const to = shiftDate(from, 13);
    void fetch(`/api/calendar?from=${from}&to=${to}&guests=1`, { cache: "no-store" }).then((response) => response.json()).then((data) => setCalendarDays(data.days ?? [])).catch(() => setCalendarDays([]));
  }, [section]);

  useEffect(() => {
    if (!authenticated || !selectedReservationId) { setAuditEvents([]); return; }
    setAuditEvents([]);
    const controller = new AbortController();
    void fetch(`/api/admin/audit?reservationId=${encodeURIComponent(selectedReservationId)}`, { cache: "no-store", signal: controller.signal })
      .then(async response => { const data = await response.json(); if (response.ok) setAuditEvents(data.events); })
      .catch(error => { if (error.name !== "AbortError") setAuditEvents([]); });
    return () => controller.abort();
  }, [selectedReservationId, authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const refresh = async () => {
      try {
        await Promise.all([load(), loadReservations()]);
        if (section === "calendar") {
          const from = luandaDate(new Date()); const to = shiftDate(from, 13);
          const calendarResponse = await fetch(`/api/calendar?from=${from}&to=${to}&guests=1`, { cache: "no-store" });
          const calendarData = await calendarResponse.json();
          if (calendarResponse.ok) setCalendarDays(calendarData.days ?? []);
        }
        if (selectedReservationId) {
          const [reservationResponse, historyResponse] = await Promise.all([
            fetch(`/api/admin/reservations?id=${encodeURIComponent(selectedReservationId)}`, { cache: "no-store" }),
            fetch(`/api/admin/audit?reservationId=${encodeURIComponent(selectedReservationId)}`, { cache: "no-store" }),
          ]);
          const reservationData = await reservationResponse.json();
          const historyData = await historyResponse.json();
          const current = reservationData.reservations?.[0] as Reservation | undefined;
          if (reservationResponse.ok && current) {
            setLinkedReservation(current);
            setReservations(items => items.map(item => item.id === current.id ? current : item));
          }
          if (historyResponse.ok) setAuditEvents(historyData.events);
        }
      } catch (error) {
        if (!stopped) setMessage(error instanceof Error ? error.message : "Could not refresh admin data");
      } finally {
        if (!stopped) timer = setTimeout(() => void refresh(), 20000);
      }
    };
    timer = setTimeout(() => void refresh(), 20000);
    return () => { stopped = true; clearTimeout(timer); };
  }, [authenticated, section, selectedReservationId, load, loadReservations]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setPassword(""); setEmail(data.email); setRole(data.role === "staff" ? "staff" : "admin");
      if (data.role === "staff") setSection("reservations");
      setAuthenticated(true); setAuthChecked(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Sign-in failed"); }
    finally { setBusy(false); }
  }

  async function requestPasswordRecovery() {
    if (!email.trim()) { setMessage("Introduza o email da conta para pedir a recuperação da palavra-passe."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível iniciar a recuperação.");
      setMessage(data.message ?? "Se existir uma conta autorizada com esse email, receberá um link para definir uma nova palavra-passe.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível iniciar a recuperação."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setAuthenticated(false); setAuthChecked(true); setRole("admin"); setEmail(""); setRooms([]); setReservations([]); setBlocks([]); setOverview(null); setAuditEvents([]); setLinkedReservation(null);
  }

  async function saveRoom(room: Room) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/rooms", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(room) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setRooms((current) => current.map((item) => item.id === room.id ? data.room : item)); await load(); setMessage(data.auditWarning ? "Quarto atualizado, mas o histórico não foi guardado. Aplique a migração de auditoria." : "Quarto atualizado e registado no histórico.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update room"); }
    finally { setBusy(false); }
  }

  async function changeStatus(reservation: Reservation, status: "confirmed" | "rejected" | "cancelled", reason = "") {
    if (status === "cancelled" && reason.trim().length < 3) { setMessage("Indique um motivo para cancelar a reserva (mínimo 3 caracteres)."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/reservations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: reservation.id, status, ...(status === "cancelled" ? { reason: reason.trim() } : {}) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setReservations((current) => current.map((item) => item.id === reservation.id ? { ...item, status: data.reservation.status } : item));
      setLinkedReservation((current) => current?.id === reservation.id ? { ...current, status: data.reservation.status } : current);
      setCancelFormReservationId(""); setCancelReason("");
      await Promise.all([load(), loadReservations()]);
      if (status === "cancelled") {
        const historyResponse = await fetch(`/api/admin/audit?reservationId=${encodeURIComponent(reservation.id)}`, { cache: "no-store" });
        const historyData = await historyResponse.json();
        if (!historyResponse.ok) throw new Error(historyData.error ?? "Não foi possível carregar o histórico da reserva.");
        setAuditEvents(historyData.events);
      }
      setMessage(status === "cancelled" ? "Reserva cancelada e motivo registado no histórico." : "Estado da reserva atualizado.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update reservation"); }
    finally { setBusy(false); }
  }

  async function reschedule(event: FormEvent<HTMLFormElement>, reservation: Reservation) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true); setMessage("");
    try {
      const localStart = String(form.get("startAt") ?? "");
      const stayMode = String(form.get("stayMode") ?? "");
      const localEndDate = String(form.get("endDate") ?? "");
      const endAt = stayMode === "24h" && localEndDate ? new Date(`${localEndDate}T12:00:00+01:00`).toISOString() : null;
      const response = await fetch("/api/admin/reservations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: reservation.id, action: "reschedule", roomId: form.get("roomId"), stayMode, startAt: new Date(`${localStart}:00+01:00`).toISOString(), endAt }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setReservations((current) => current.map((item) => item.id === reservation.id ? { ...item, room_id: data.reservation.room_id, stay_mode: data.reservation.stay_mode, stay_period: data.reservation.stay_period } : item));
      setLinkedReservation((current) => current?.id === reservation.id ? { ...current, room_id: data.reservation.room_id, stay_mode: data.reservation.stay_mode, stay_period: data.reservation.stay_period } : current);
      setMessage("Reserva alterada e registada no histórico.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not change reservation"); }
    finally { setBusy(false); }
  }

  async function createManualReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true); setMessage("");
    const mode = String(form.get("stayMode") ?? "");
    const startValue = String(form.get("startAt") ?? "");
    const endDate = String(form.get("endDate") ?? "");
    try {
      const response = await fetch("/api/admin/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        roomId: form.get("roomId"), stayMode: mode,
        startAt: new Date(`${startValue}:00+01:00`).toISOString(),
        endAt: mode === "24h" && endDate ? new Date(`${endDate}T12:00:00+01:00`).toISOString() : null,
        guestCount: Number(form.get("guestCount")), guestName: form.get("guestName"), guestPhone: form.get("guestPhone"),
        guestEmail: form.get("guestEmail"), guestNotes: form.get("guestNotes"), status: form.get("status"),
      }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setManualOpen(false); setSection("reservations"); setReservationPage(1); setStatusFilter(""); setSearch(""); setRoomFilter(""); setModeFilter(""); setFromFilter(""); setToFilter("");
      await load();
      const refreshed = await fetch("/api/admin/reservations?page=1", { cache: "no-store" });
      const refreshedData = await refreshed.json(); if (refreshed.ok) { setReservations(refreshedData.reservations); setReservationTotal(refreshedData.total); }
      setMessage("Reserva manual criada e registada no histórico.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível criar a reserva manual."); }
    finally { setBusy(false); }
  }

  function setModeInputTime(event: ChangeEvent<HTMLSelectElement>) {
    const form = event.currentTarget.form;
    const input = form?.elements.namedItem("startAt") as HTMLInputElement | null;
    if (!input?.value) return;
    const date = input.value.split("T")[0];
    if (event.currentTarget.value === "24h") input.value = `${date}T12:00`;
    else if (event.currentTarget.value === "noturna") input.value = `${date}T22:00`;
  }

  async function createBlock(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/blocks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId: blockRoom, startAt: new Date(`${blockStart}:00+01:00`).toISOString(), endAt: new Date(`${blockEnd}:00+01:00`).toISOString(), reason: blockReason }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      const blocksResponse = await fetch("/api/admin/blocks", { cache: "no-store" });
      const blocksData = await blocksResponse.json(); if (blocksResponse.ok) setBlocks(blocksData.blocks);
      setMessage(data.auditWarning ? "Bloqueio criado, mas o histórico não foi guardado. Aplique a migração de auditoria." : "Bloqueio criado e registado no histórico."); setBlockReason("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not create room block"); }
    finally { setBusy(false); }
  }

  function updateRoom(id: string, patch: Partial<Room>) { setRooms((current) => current.map((room) => room.id === id ? { ...room, ...patch } : room)); }

  const nav: { id: Section; label: string; badge?: number }[] = [
    { id: "overview", label: "Visão geral" }, { id: "reservations", label: "Reservas", badge: overview?.pending || undefined },
    { id: "calendar", label: "Calendário e disponibilidade" }, { id: "rooms", label: "Quartos" },
    { id: "menu", label: "Cardápio" },
    { id: "customers", label: "Clientes" },
    { id: "payments", label: "Pagamentos" },
    { id: "team", label: "Equipa e permissões" }, { id: "activity", label: "Histórico de atividades" },
    { id: "exports", label: "Exportações semanais" },
    { id: "newsletter", label: "Newsletter" },
    { id: "settings", label: "Configurações" },
  ];
  const visibleNav = role === "admin" ? nav : nav.filter(item => item.id === "reservations" || item.id === "calendar");
  const navGroups: { title: string; items: { id: Section | null; label: string; badge?: number }[] }[] = role === "admin" ? [
    { title: "Principal", items: nav.slice(0, 3) },
    { title: "Operações", items: nav.slice(3, 7) },
    { title: "Administração", items: nav.slice(7) },
  ] : [{ title: "Operações", items: visibleNav }];
  const today = luandaDate(new Date());
  const stats = overview ? [
    { label: "Ocupação hoje", value: overview.occupiedToday, note: "Reservas ativas no dia" },
    { label: "Pedidos pendentes", value: overview.pending, note: "Dentro do prazo de retenção" },
    { label: "Próximos 7 dias", value: overview.upcoming, note: "Estadias que cruzam o período" },
    { label: "Quartos reserváveis", value: overview.bookableRooms, note: "Publicados e operacionais" },
  ] : [];
  const totalPages = Math.max(1, Math.ceil(reservationTotal / 20));

  if (!authChecked) return <main className="grid min-h-screen place-items-center text-sm text-stone">A verificar sessão…</main>;
  if (!authenticated) return <main className="mx-auto min-h-screen max-w-lg px-5 py-16"><div className="rounded border border-sand-deep bg-paper p-7 shadow-sm"><p className="font-meta text-xs uppercase tracking-[.18em] text-gold">Villa Valrosa Resort</p><h1 className="mt-2 font-serif text-3xl text-palm">Administração</h1><p className="mt-2 text-sm text-stone">Entre com uma conta Supabase Auth autorizada para gerir o resort.</p><form onSubmit={signIn} className="mt-7 space-y-4"><label className="block text-sm text-brown">Email<input name="email" required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className={field}/></label><label className="block text-sm text-brown">Palavra-passe<input name="password" required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={field}/></label><div className="flex flex-wrap items-center gap-4"><button disabled={busy} className="min-h-11 rounded bg-palm px-5 text-sm text-white hover:bg-palm-soft disabled:opacity-60">{busy ? "A entrar…" : "Entrar"}</button><button type="button" disabled={busy} onClick={() => void requestPasswordRecovery()} className="min-h-11 text-sm text-palm underline underline-offset-4 hover:text-palm-soft disabled:opacity-60">Esqueci a palavra-passe</button></div></form>{message && <p role="status" className={`mt-4 text-sm ${message.startsWith("Se existir uma conta autorizada") ? "text-palm" : "text-terracotta"}`}>{message}</p>}</div></main>;

  return <main className="min-h-screen bg-ivory text-ink md:flex">
    <aside className={`${sidebarCollapsed ? "md:w-[76px]" : "md:w-[250px]"} hidden shrink-0 bg-palm px-3 py-5 text-white transition-[width] md:flex md:flex-col`}>
      <div className={`mb-8 flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between px-2"}`}><div className={sidebarCollapsed ? "sr-only" : ""}><p className="font-meta text-[10px] uppercase tracking-[.2em] text-champagne">Villa Valrosa</p><p className="mt-1 font-serif text-xl">Operações</p></div><button type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? "Expandir menu" : "Recolher menu"} className="rounded border border-white/20 px-2 py-1 text-sm text-white hover:bg-white/10">{sidebarCollapsed ? "»" : "«"}</button></div>
      <nav className="space-y-5">{navGroups.map(group=><div key={group.title}><p className={`mb-2 px-3 font-meta text-[10px] uppercase tracking-[.18em] text-white/55 ${sidebarCollapsed?"sr-only":""}`}>{group.title}</p><div className="space-y-1">{group.items.map((item,index)=><button key={`${group.title}-${item.label}`} type="button" disabled={!item.id} title={sidebarCollapsed?`${item.label}${item.id?"":" · Por configurar"}`:!item.id?"Módulo ainda não configurado":undefined} onClick={()=>item.id&&setSection(item.id)} className={`flex min-h-10 w-full items-center justify-between rounded px-3 text-left text-sm ${!item.id?"cursor-not-allowed text-white/35":section===item.id?"bg-white/15 text-white":"text-white/75 hover:bg-white/8 hover:text-white"}`}><span className={sidebarCollapsed?"sr-only":""}>{item.label}</span><span className="mx-auto hidden md:inline">{sidebarCollapsed?item.label.slice(0,1):""}</span>{item.badge?<span className="rounded-full bg-brass px-2 py-0.5 text-[10px] font-medium text-white">{item.badge}</span>:!item.id&&!sidebarCollapsed?<span className="text-[9px] uppercase text-white/40">Por configurar</span>:null}</button>)}</div></div>)}</nav>
      <div className={`mt-auto border-t border-white/15 pt-4 ${sidebarCollapsed ? "text-center" : "px-2"}`}><p className={`text-xs text-white/60 ${sidebarCollapsed ? "sr-only" : ""}`}>{authBypassed ? "Modo de acesso" : "Autenticado como"}</p><p className="mt-1 truncate text-xs text-white/85">{email}</p>{!authBypassed&&<button type="button" onClick={() => void signOut()} className="mt-4 w-full rounded border border-white/20 px-3 py-2 text-left text-xs text-white hover:bg-white/10">{sidebarCollapsed ? "↪" : "Terminar sessão"}</button>}</div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 border-b border-sand-deep/70 bg-paper/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8"><div className="flex items-center justify-between gap-3"><div><p className="font-meta text-[10px] uppercase tracking-[.18em] text-gold">Villa Valrosa Resort</p><h1 className="font-serif text-2xl text-palm">{nav.find(item => item.id === section)?.label}</h1></div><div className="flex items-center gap-3"><span className="hidden text-xs text-stone sm:block">{formatDate(today, { dateStyle: "full" })}</span>{!authBypassed&&<button type="button" onClick={() => void signOut()} className="rounded border border-sand-deep px-3 py-2 text-xs text-brown md:hidden">Sair</button>}</div></div><nav className="mt-3 flex gap-1 overflow-x-auto pb-0.5 md:hidden">{visibleNav.map(item => <button key={item.id} onClick={() => setSection(item.id)} className={`shrink-0 rounded px-3 py-2 text-xs ${section === item.id ? "bg-palm text-white" : "bg-sand/60 text-stone"}`}>{item.label}{item.badge ? ` · ${item.badge}` : ""}</button>)}</nav></header>
      <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
        {authBypassed&&<p role="status" className="border border-brass/60 bg-champagne/40 px-4 py-3 text-sm text-brown">Acesso local de desenvolvimento sem login. {canWrite?"As alterações serão registadas com a identidade administrativa configurada para auditoria.":<>O painel está em modo de leitura para preservar o histórico de auditoria. Para permitir alterações, configure o UUID de uma conta administrativa em <code>ADMIN_AUTH_BYPASS_USER_ID</code>.</>}</p>}
        {message && <p role="status" className="rounded border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}<button type="button" onClick={() => setMessage("")} className="float-right px-2 text-gold" aria-label="Fechar">×</button></p>}

        {section === "overview" && <div className="space-y-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-stone">Resumo operacional · {formatDate(today, { dateStyle: "long" })}</p><h2 className="mt-1 font-serif text-2xl text-brown">Operação do resort</h2></div><div className="flex flex-wrap gap-2"><button onClick={() => { setManualOpen(true); setSection("reservations"); }} className="rounded bg-palm px-4 py-2.5 text-xs font-medium text-white hover:bg-palm-soft">+ Criar reserva</button><button onClick={() => setSection("calendar")} className="rounded border border-sand-deep bg-paper px-4 py-2.5 text-xs text-brown hover:bg-sand/40">Consultar disponibilidade</button></div></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(stat => <div key={stat.label} className="border-l-2 border-brass bg-paper px-4 py-3 shadow-[0_1px_3px_rgba(46,30,15,.06)]"><p className="text-xs text-stone">{stat.label}</p><p className="mt-1 font-serif text-3xl leading-none text-palm">{stat.value}</p><p className="mt-2 text-[11px] text-stone">{stat.note}</p></div>)}</div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,.8fr)]"><section className="min-w-0 border border-sand-deep/80 bg-paper"><div className="flex items-center justify-between border-b border-sand-deep/70 px-4 py-3"><div><h3 className="font-serif text-lg text-brown">Pedidos recentes</h3><p className="text-[11px] text-stone">Os mais recentes da lista</p></div><button onClick={() => setSection("reservations")} className="text-xs text-gold underline underline-offset-4">Ver todos</button></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-sand/40 text-[10px] uppercase tracking-wider text-stone"><tr><th className="px-4 py-2">Código</th><th className="px-4 py-2">Cliente</th><th className="px-4 py-2">Quarto</th><th className="px-4 py-2">Entrada</th><th className="px-4 py-2">Estado</th></tr></thead><tbody>{reservations.slice(0,6).map(item => <tr key={item.id} onClick={() => { setLinkedReservation(null); setSelectedReservationId(item.id); setSection("reservations"); }} className="cursor-pointer border-t border-sand-deep/40 hover:bg-sand/25"><td className="px-4 py-3 font-medium text-palm">{item.booking_code}</td><td className="px-4 py-3">{item.guest_name}</td><td className="px-4 py-3">{roomName(item, rooms)}</td><td className="px-4 py-3">{formatInstant(rangeBounds(item.stay_period).start)}</td><td className="px-4 py-3"><StatusBadge status={item.status}/></td></tr>)}{!reservations.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-stone">Ainda não existem reservas.</td></tr>}</tbody></table></div></section>
            <section className="space-y-4"><div className="border border-sand-deep/80 bg-paper p-4"><h3 className="font-serif text-lg text-brown">Integrações</h3><div className="mt-3 flex items-center justify-between border-t border-sand-deep/60 pt-3 text-xs"><span>Notificações Telegram</span><span className={`rounded-full px-2.5 py-1 ${overview?.telegramConfigured ? "bg-palm-faint text-palm" : "bg-sand/60 text-stone"}`}>{overview?.telegramConfigured ? "Configurado" : "A aguardar configuração"}</span></div><div className="mt-3 flex items-center justify-between border-t border-sand-deep/60 pt-3 text-xs"><span>Pagamentos</span><button type="button" onClick={() => setSection("payments")} className={`rounded-full px-2.5 py-1 ${overview?.paymentsConfigured ? "bg-palm-faint text-palm" : "bg-sand/60 text-stone"}`}>{overview?.paymentsConfigured ? "Métodos configurados · Abrir" : "Configurar métodos · Abrir"}</button></div></div><div className="border border-sand-deep/80 bg-paper p-4"><div className="flex items-center justify-between"><h3 className="font-serif text-lg text-brown">Disponibilidade próxima</h3><button onClick={() => setSection("calendar")} className="text-xs text-gold">Calendário →</button></div><p className="mt-2 text-sm text-stone">Consulte os quartos livres por dia, os pedidos recebidos e os bloqueios operacionais.</p></div></section>
          </div></div>}

        {section === "reservations" && <section className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-serif text-2xl text-brown">Reservas</h2><p className="mt-1 text-xs text-stone">{reservationTotal} registos · decisões e alterações ficam auditadas</p></div><div className="flex flex-wrap items-center gap-3">{role === "admin" && <><button onClick={()=>setSection("payments")} className="rounded border border-sand-deep px-4 py-2.5 text-xs text-brown hover:bg-sand/50">Pagamentos</button><button onClick={()=>setManualOpen(value=>!value)} className="rounded bg-palm px-4 py-2.5 text-xs font-medium text-white hover:bg-palm-soft">{manualOpen?"Fechar formulário":"+ Criar reserva manual"}</button></>}</div></div>
          {role === "admin" && manualOpen&&<form onSubmit={event=>void createManualReservation(event)} className="grid gap-3 border border-sand-deep/80 bg-paper p-4 sm:grid-cols-2 lg:grid-cols-4"><div className="sm:col-span-2 lg:col-span-4"><h3 className="font-serif text-lg text-brown">Nova reserva manual</h3><p className="text-xs text-stone">A operação valida disponibilidade e guarda a ação no histórico.</p></div><label className="text-[10px] uppercase text-stone">Quarto<select required name="roomId" defaultValue="" className={field}><option value="" disabled>Selecionar</option>{rooms.filter(room=>room.is_published&&room.is_bookable&&room.operational_status==="operational").map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select></label><label className="text-[10px] uppercase text-stone">Modalidade<select name="stayMode" defaultValue="24h" onChange={setModeInputTime} className={field}><option value="2h">2 horas</option><option value="noturna">Noturna</option><option value="24h">24 horas</option></select></label><label className="text-[10px] uppercase text-stone">Entrada (Luanda)<input required name="startAt" type="datetime-local" defaultValue={`${shiftDate(today,2)}T12:00`} className={field}/></label><label className="text-[10px] uppercase text-stone">Saída (24h)<input name="endDate" type="date" defaultValue={shiftDate(today,3)} className={field}/></label><label className="text-[10px] uppercase text-stone">Nome do cliente<input required name="guestName" maxLength={160} className={field}/></label><label className="text-[10px] uppercase text-stone">Telefone<input required name="guestPhone" maxLength={60} type="tel" className={field}/></label><label className="text-[10px] uppercase text-stone">Email<input name="guestEmail" maxLength={200} type="email" className={field}/></label><label className="text-[10px] uppercase text-stone">Hóspedes<input required name="guestCount" type="number" min={1} defaultValue={1} className={field}/></label><label className="text-[10px] uppercase text-stone">Estado inicial<select name="status" defaultValue="confirmed" className={field}><option value="confirmed">Confirmada</option><option value="pending">Pendente</option></select></label><label className="text-[10px] uppercase text-stone sm:col-span-2 lg:col-span-3">Observações<textarea name="guestNotes" maxLength={2000} rows={2} className={field}/></label><div className="flex items-end"><button disabled={busy} className="min-h-10 w-full rounded bg-palm px-4 text-xs text-white disabled:opacity-50">Criar reserva</button></div></form>}
          <div className="flex flex-wrap gap-2 border-b border-sand-deep/70 pb-3">{[{label:"Todas",value:""},{label:"Pendentes",value:"pending"},{label:"Confirmadas",value:"confirmed"}].map(item => <button key={item.label} onClick={() => setStatusFilter(item.value)} className={`rounded px-3 py-2 text-xs ${statusFilter === item.value ? "bg-palm text-white" : "bg-paper text-stone hover:bg-sand/50"}`}>{item.label}{item.value === "pending" && overview?.pending ? ` (${overview.pending})` : ""}</button>)}<button onClick={() => { setStatusFilter(""); setFromFilter(today); setToFilter(shiftDate(today,7)); setReservationPage(1); }} className="rounded bg-paper px-3 py-2 text-xs text-stone hover:bg-sand/50">Próximos 7 dias</button></div>
          <div className="grid gap-2 rounded border border-sand-deep/70 bg-paper p-3 sm:grid-cols-2 lg:grid-cols-6"><label className="text-[10px] uppercase tracking-wide text-stone lg:col-span-2">Pesquisar<input name="reservationSearch" type="search" placeholder="Nome, email, telefone ou código" value={search} onChange={event => setSearch(event.target.value)} className={field}/></label><label className="text-[10px] uppercase tracking-wide text-stone">Quarto<select name="roomFilter" value={roomFilter} onChange={event => setRoomFilter(event.target.value)} className={field}><option value="">Todos</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select></label><label className="text-[10px] uppercase tracking-wide text-stone">Modalidade<select name="modeFilter" value={modeFilter} onChange={event => setModeFilter(event.target.value)} className={field}><option value="">Todas</option><option value="2h">2 horas</option><option value="noturna">Noturna</option><option value="24h">24 horas</option></select></label><label className="text-[10px] uppercase tracking-wide text-stone">Entrada desde<input name="fromDate" type="date" value={fromFilter} onChange={event=>setFromFilter(event.target.value)} className={field}/></label><label className="text-[10px] uppercase tracking-wide text-stone">Até<input name="toDate" type="date" value={toFilter} onChange={event=>setToFilter(event.target.value)} className={field}/></label></div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]"><div className="min-w-0 overflow-hidden border border-sand-deep/80 bg-paper"><div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-xs"><thead className="bg-palm/5 text-[10px] uppercase tracking-wider text-stone"><tr><th className="px-3 py-3"><SortButton label="Código" field="booking_code" sort={sort} direction={direction} onSort={(field,direction)=>{setSort(field);setDirection(direction)}}/></th><th className="px-3 py-3">Cliente / contacto</th><th className="px-3 py-3">Quarto</th><th className="px-3 py-3">Estadia</th><th className="px-3 py-3"><SortButton label="Entrada e saída" field="stay_period" sort={sort} direction={direction} onSort={(field,direction)=>{setSort(field);setDirection(direction)}}/></th><th className="px-3 py-3">Estado</th><th className="px-3 py-3">Criada</th></tr></thead><tbody>{reservations.map(item=><tr key={item.id} onClick={()=>{setLinkedReservation(null);setSelectedReservationId(item.id)}} className={`cursor-pointer border-t border-sand-deep/50 hover:bg-sand/25 ${selectedReservationId===item.id?"bg-palm-faint/70":""}`}><td className="px-3 py-3 font-medium text-palm">{item.booking_code}</td><td className="px-3 py-3"><span className="block font-medium text-ink">{item.guest_name}</span><span className="mt-1 block text-[11px] text-stone">{item.guest_phone}{item.guest_email?` · ${item.guest_email}`:""}</span></td><td className="px-3 py-3">{roomName(item,rooms)}</td><td className="px-3 py-3">{modeLabel(item.stay_mode)}</td><td className="px-3 py-3"><span className="block">{formatInstant(rangeBounds(item.stay_period).start)}</span><span className="mt-1 block text-[11px] text-stone">até {formatInstant(rangeBounds(item.stay_period).end)}</span></td><td className="px-3 py-3"><StatusBadge status={item.status}/></td><td className="px-3 py-3 text-stone">{formatInstant(item.created_at)}</td></tr>)}{!reservations.length&&<tr><td colSpan={7} className="px-4 py-12 text-center text-stone">Nenhum resultado para estes filtros.</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-sand-deep/60 px-3 py-3 text-xs text-stone"><span>{reservationTotal ? `${(reservationPage-1)*20+1}–${Math.min(reservationPage*20,reservationTotal)} de ${reservationTotal}` : "0 resultados"}</span><div className="flex gap-2"><button disabled={reservationPage<=1} onClick={()=>setReservationPage(page=>Math.max(1,page-1))} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Anterior</button><button disabled={reservationPage>=totalPages} onClick={()=>setReservationPage(page=>Math.min(totalPages,page+1))} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Seguinte</button></div></div></div>
            {selectedReservation && <aside className="h-fit border border-sand-deep/80 bg-paper p-4 xl:sticky xl:top-28"><div className="flex items-start justify-between gap-3"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Ficha da reserva</p><h3 className="mt-1 font-serif text-xl text-brown">{selectedReservation.booking_code}</h3></div><button onClick={()=>setSelectedReservationId("")} className="text-lg text-stone" aria-label="Fechar ficha">×</button></div><div className="mt-3 flex items-center justify-between"><span className="text-sm font-medium">{selectedReservation.guest_name}</span><StatusBadge status={selectedReservation.status}/></div><dl className="mt-4 divide-y divide-sand-deep/50 text-xs"><Detail label="Telefone" value={selectedReservation.guest_phone}/><Detail label="Email" value={selectedReservation.guest_email||"—"}/><Detail label="Quarto" value={roomName(selectedReservation,rooms)}/><Detail label="Modalidade" value={modeLabel(selectedReservation.stay_mode)}/><Detail label="Entrada" value={formatInstant(rangeBounds(selectedReservation.stay_period).start)}/><Detail label="Saída" value={formatInstant(rangeBounds(selectedReservation.stay_period).end)}/><Detail label="Hóspedes" value={String(selectedReservation.guest_count)}/><Detail label="Retenção até" value={formatInstant(selectedReservation.hold_until)}/></dl>{selectedReservation.guest_notes&&<p className="mt-4 border-t border-sand-deep/50 pt-3 text-xs leading-relaxed text-stone">{selectedReservation.guest_notes}</p>}
               {selectedReservation.status==="cancelled"&&typeof cancellationReason==="string"&&<div className="mt-4 border-l-2 border-terracotta bg-terracotta/5 px-3 py-2.5"><p className="text-[10px] font-medium uppercase tracking-wider text-terracotta">Motivo do cancelamento</p><p className="mt-1 text-xs leading-relaxed text-ink">{cancellationReason}</p></div>}
               <div className="mt-4 flex flex-wrap gap-2 border-t border-sand-deep/60 pt-4">{selectedReservation.status==="pending"&&cancelFormReservationId!==selectedReservation.id&&<><button disabled={busy} onClick={()=>void changeStatus(selectedReservation,"confirmed")} className="rounded bg-palm px-3 py-2 text-xs text-white disabled:opacity-50">Confirmar</button><button disabled={busy} onClick={()=>void changeStatus(selectedReservation,"rejected")} className="rounded border border-sand-deep px-3 py-2 text-xs text-brown disabled:opacity-50">Rejeitar</button></>}{["pending","confirmed"].includes(selectedReservation.status)&&(role === "admin" || selectedReservation.status === "pending")&&cancelFormReservationId!==selectedReservation.id&&<button disabled={busy} onClick={()=>{setCancelFormReservationId(selectedReservation.id);setCancelReason("");setMessage("")}} className="rounded border border-terracotta/40 px-3 py-2 text-xs text-terracotta disabled:opacity-50">Cancelar</button>}</div>
              {cancelFormReservationId===selectedReservation.id&&["pending","confirmed"].includes(selectedReservation.status)&&(role === "admin" || selectedReservation.status === "pending")&&<form onSubmit={event=>{event.preventDefault();void changeStatus(selectedReservation,"cancelled",cancelReason)}} className="mt-3 space-y-2 border-l-2 border-terracotta/50 pl-3"><label className="block text-[10px] font-medium uppercase tracking-wider text-stone">Motivo do cancelamento<textarea name="cancellationReason" required minLength={3} maxLength={1000} rows={3} value={cancelReason} onChange={event=>setCancelReason(event.target.value)} className={field}/></label><div className="flex gap-2"><button disabled={busy||cancelReason.trim().length<3} className="rounded bg-terracotta px-3 py-2 text-xs text-white disabled:opacity-50">Confirmar cancelamento</button><button type="button" disabled={busy} onClick={()=>{setCancelFormReservationId("");setCancelReason("")}} className="rounded border border-sand-deep px-3 py-2 text-xs text-stone">Voltar</button></div></form>}
              {role === "admin"&&["pending","confirmed"].includes(selectedReservation.status)&&<form key={selectedReservation.id} onSubmit={event=>void reschedule(event,selectedReservation)} className="mt-4 space-y-3 border-t border-sand-deep/60 pt-4"><p className="text-[10px] font-medium uppercase tracking-wider text-stone">Alterar quarto ou horário</p><label className="block text-[10px] uppercase text-stone">Quarto<select name="roomId" defaultValue={selectedReservation.room_id} className={field}>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select></label><label className="block text-[10px] uppercase text-stone">Modalidade<select name="stayMode" defaultValue={selectedReservation.stay_mode} onChange={setModeInputTime} className={field}><option value="2h">2 horas</option><option value="noturna">Noturna</option><option value="24h">24 horas</option></select></label><label className="block text-[10px] uppercase text-stone">Nova entrada (Luanda)<input name="startAt" required type="datetime-local" defaultValue={rangeStartInput(selectedReservation.stay_period)} className={field}/></label><label className="block text-[10px] uppercase text-stone">Saída (para 24 horas)<input name="endDate" type="date" defaultValue={rangeEndDate(selectedReservation.stay_period)} className={field}/></label><button disabled={busy} className="w-full rounded border border-sand-deep px-3 py-2 text-xs text-brown disabled:opacity-50">Guardar alteração</button></form>}
              <div className="mt-4 border-t border-sand-deep/60 pt-4"><h4 className="font-meta text-[10px] font-medium uppercase tracking-wider text-stone">Histórico de atividade</h4><div className="mt-2 space-y-2">{auditEvents.map(event=><div key={event.id} className="border-l border-brass pl-3"><p className="text-[11px] font-medium text-ink">{auditLabel(event.event_type)}</p><p className="mt-0.5 text-[10px] text-stone">{formatInstant(event.created_at)}{event.actor_id?` · ${event.actor_id.slice(0,8)}`:" · Sistema"}</p>{typeof event.details.reason==="string"&&<p className="mt-1 text-xs leading-relaxed text-stone">Motivo: {event.details.reason}</p>}</div>)}{!auditEvents.length&&<p className="text-[11px] text-stone">Sem atividade registada.</p>}</div></div>
            </aside>}
          </div></section>}

        {section === "calendar" && <section className="space-y-5"><div><h2 className="font-serif text-2xl text-brown">Calendário e disponibilidade</h2><p className="mt-1 text-xs text-stone">Disponibilidade diária para uma pessoa, calculada por quarto. A confirmação valida o intervalo completo.</p></div><div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7">{calendarDays.map(day=><div key={day.stay_date} className={`border px-3 py-3 ${day.available_rooms===0?"border-terracotta/35 bg-terracotta/5":"border-sand-deep/70 bg-paper"}`}><p className="text-xs text-stone">{formatDate(day.stay_date,{weekday:"short",day:"numeric",month:"short"})}</p><p className="mt-2 font-serif text-2xl text-palm">{day.available_rooms}<span className="ml-1 font-sans text-xs text-stone">/{day.total_rooms}</span></p><p className="mt-1 text-[10px] text-stone">{day.available_rooms===0?"Sem quartos livres":"Quartos disponíveis"}</p></div>)}</div>
          {role === "admin" && <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.9fr)]"><div className="border border-sand-deep/80 bg-paper p-4"><h3 className="font-serif text-lg text-brown">Criar bloqueio de quarto</h3><form onSubmit={createBlock} className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-[10px] uppercase text-stone">Quarto<select name="blockRoom" required value={blockRoom} onChange={event=>setBlockRoom(event.target.value)} className={field}><option value="">Selecionar</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select></label><label className="text-[10px] uppercase text-stone">Motivo<input name="blockReason" maxLength={300} value={blockReason} onChange={event=>setBlockReason(event.target.value)} className={field}/></label><label className="text-[10px] uppercase text-stone">Início (Luanda)<input name="blockStart" required type="datetime-local" value={blockStart} onChange={event=>setBlockStart(event.target.value)} className={field}/></label><label className="text-[10px] uppercase text-stone">Fim (Luanda)<input name="blockEnd" required type="datetime-local" value={blockEnd} onChange={event=>setBlockEnd(event.target.value)} className={field}/></label><button disabled={busy} className="min-h-10 rounded bg-palm px-4 text-xs text-white disabled:opacity-50">Criar bloqueio</button></form></div><div className="border border-sand-deep/80 bg-paper"><div className="border-b border-sand-deep/60 px-4 py-3"><h3 className="font-serif text-lg text-brown">Bloqueios recentes</h3></div><div className="divide-y divide-sand-deep/50">{blocks.slice(0,8).map(block=><div key={block.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-xs"><div><p className="font-medium">{block.rooms?.name??roomById(block.room_id,rooms)?.name??"Quarto"}</p><p className="mt-1 text-stone">{block.reason||"Bloqueio operacional"}</p></div><p className="text-right text-stone">{formatPeriod(block.blocked_period)}</p></div>)}{!blocks.length&&<p className="px-4 py-8 text-center text-xs text-stone">Sem bloqueios registados.</p>}</div></div></div>}</section>}

        {section === "rooms" && <section className="space-y-4"><div><h2 className="font-serif text-2xl text-brown">Quartos</h2><p className="mt-1 text-xs text-stone">Catálogo, operação e publicação. As alterações são guardadas no Supabase.</p></div><div className="overflow-x-auto border border-sand-deep/80 bg-paper"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-palm/5 text-[10px] uppercase tracking-wider text-stone"><tr><th className="px-4 py-3">Quarto</th><th className="px-4 py-3">Capacidade</th><th className="px-4 py-3">Operação</th><th className="px-4 py-3">Publicado</th><th className="px-4 py-3">Reservável</th><th className="px-4 py-3"/></tr></thead><tbody>{rooms.map(room=><Fragment key={room.id}><tr className="border-t border-sand-deep/50"><td className="px-4 py-3 font-medium text-palm">{room.name}</td><td className="px-4 py-3">{room.capacity??"—"}</td><td className="px-4 py-3">{room.operational_status==="operational"?"Operacional":room.operational_status==="in_preparation"?"Em preparação":"Manutenção"}</td><td className="px-4 py-3">{room.is_published?"Sim":"Não"}</td><td className="px-4 py-3">{room.is_bookable?"Sim":"Não"}</td><td className="px-4 py-3"><button onClick={()=>setEditingRoomId(editingRoomId===room.id?"":room.id)} className="text-gold underline underline-offset-4">{editingRoomId===room.id?"Fechar":"Editar"}</button></td></tr>{editingRoomId===room.id&&<tr className="border-t border-sand-deep/50 bg-ivory"><td colSpan={6} className="p-4"><div className="grid gap-3 sm:grid-cols-2"><label className="text-[10px] uppercase text-stone">Nome<input name="roomName" value={room.name} onChange={event=>updateRoom(room.id,{name:event.target.value})} className={field}/></label><label className="text-[10px] uppercase text-stone">Capacidade<input name="roomCapacity" type="number" min={1} value={room.capacity??""} onChange={event=>updateRoom(room.id,{capacity:event.target.value?Number(event.target.value):null})} className={field}/></label><label className="text-[10px] uppercase text-stone sm:col-span-2">Descrição<textarea name="roomDescription" rows={2} value={room.description??""} onChange={event=>updateRoom(room.id,{description:event.target.value||null})} className={field}/></label><label className="text-[10px] uppercase text-stone sm:col-span-2">Comodidades, separadas por vírgulas<input name="roomAmenities" value={room.amenities.join(", ")} onChange={event=>updateRoom(room.id,{amenities:event.target.value.split(",").map(value=>value.trim()).filter(Boolean)})} className={field}/></label><label className="text-[10px] uppercase text-stone sm:col-span-2">URLs das fotografias<input name="roomPhotos" value={room.photos.join(", ")} onChange={event=>updateRoom(room.id,{photos:event.target.value.split(",").map(value=>value.trim()).filter(Boolean)})} className={field}/></label><label className="text-[10px] uppercase text-stone">Estado operacional<select name="roomOperationalStatus" value={room.operational_status} onChange={event=>updateRoom(room.id,{operational_status:event.target.value as Room["operational_status"],is_bookable:event.target.value==="operational"?room.is_bookable:false})} className={field}><option value="operational">Operacional</option><option value="in_preparation">Em preparação</option><option value="maintenance">Manutenção</option></select></label><div className="flex items-end gap-5 pb-2 text-xs text-stone"><label><input name="roomPublished" type="checkbox" checked={room.is_published} onChange={event=>updateRoom(room.id,{is_published:event.target.checked})}/> Publicado</label><label><input name="roomBookable" type="checkbox" checked={room.is_bookable} disabled={room.operational_status!=="operational"} onChange={event=>updateRoom(room.id,{is_bookable:event.target.checked})}/> Reservável</label></div></div><button disabled={busy} onClick={()=>void saveRoom(room)} className="mt-3 rounded bg-palm px-4 py-2 text-xs text-white disabled:opacity-50">Guardar alterações</button></td></tr>}</Fragment>)}</tbody></table></div></section>}
        {section === "menu" && role === "admin" && <MenuSectionAdmin canWrite={!authBypassed||canWrite}/>}
        {section === "customers" && role === "admin" && <CustomersSection/>}
        {section === "payments" && role === "admin" && <PaymentsSection focusPaymentId={focusPaymentId}/>}
        {section === "team" && role === "admin" && <TeamSection canWrite={!authBypassed||canWrite}/>}
        {section === "activity" && role === "admin" && <ActivitySection/>}
        {section === "exports" && role === "admin" && <ExportsSection/>}
        {section === "newsletter" && role === "admin" && <NewsletterSection/>}
        {section === "settings" && role === "admin" && <SettingsSection canWrite={!authBypassed||canWrite}/>}
      </div>
    </div>
  </main>;
}

function rangeBounds(range: string) {
  const values = range.replace(/^[[(]/, "").replace(/[)\]]$/, "").split(",");
  return { start: values[0]?.replace(/^"|"$/g, "").trim() ?? "", end: values[1]?.replace(/^"|"$/g, "").trim() ?? "" };
}

function rangeStartInput(range: string) {
  const start = rangeBounds(range).start;
  const date = new Date(start);
  if (Number.isNaN(date.valueOf())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
  return parts.replace(" ", "T");
}

function rangeEndDate(range: string) {
  const date = new Date(rangeBounds(range).end);
  if (Number.isNaN(date.valueOf())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function roomName(reservation: Reservation, rooms: Room[]) {
  return rooms.find(room => room.id === reservation.room_id)?.name ?? reservation.rooms?.name ?? "Quarto";
}

function roomById(id: string, rooms: Room[]) { return rooms.find(room => room.id === id); }

function modeLabel(mode: string) { return mode === "2h" ? "2 horas" : mode === "noturna" ? "Noturna" : "24 horas"; }

function auditLabel(event: string) {
  const labels: Record<string, string> = { request_created: "Pedido criado", status_changed: "Estado alterado", booking_rescheduled: "Reserva alterada", manual_booking_created: "Reserva manual criada" };
  return labels[event] ?? event.replaceAll("_", " ");
}

function formatInstant(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Luanda" }).format(date);
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  const date = value.includes("T") ? new Date(value) : new Date(`${value}T12:00:00+01:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat("pt-PT", { ...options, timeZone: "Africa/Luanda" }).format(date);
}

function formatPeriod(range: string) {
  const bounds = rangeBounds(range);
  return `${formatInstant(bounds.start)} — ${formatInstant(bounds.end)}`;
}

function luandaDate(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function StatusBadge({ status }: { status: string }) {
  const label: Record<string, string> = { pending: "Pendente", confirmed: "Confirmada", rejected: "Rejeitada", cancelled: "Cancelada", expired: "Expirada" };
  const style: Record<string, string> = { pending: "bg-amber-50 text-amber-800", confirmed: "bg-palm-faint text-palm", rejected: "bg-terracotta/10 text-terracotta", cancelled: "bg-sand/70 text-stone", expired: "bg-stone/10 text-stone" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${style[status] ?? "bg-sand/70 text-stone"}`}>{label[status] ?? status}</span>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 py-2"><dt className="text-stone">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>;
}

function SortButton({ label, field, sort, direction, onSort }: { label: string; field: string; sort: string; direction: "asc"|"desc"; onSort: (field: string, direction: "asc"|"desc")=>void }) {
  return <button type="button" onClick={()=>onSort(field,sort===field&&direction==="asc"?"desc":"asc")} className="hover:text-palm">{label}{sort===field?direction==="asc"?" ↑":" ↓":""}</button>;
}
