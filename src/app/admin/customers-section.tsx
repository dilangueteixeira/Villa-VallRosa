"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Customer = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  created_at: string;
  updated_at: string;
};

type Reservation = {
  id: string;
  booking_code: string;
  stay_mode: string;
  stay_period: string;
  guest_count: number;
  guest_name: string;
  guest_email: string | null;
  guest_phone: string;
  status: string;
  created_at: string;
  rooms?: { name: string } | { name: string }[] | null;
  stay_modes?: { name: string } | { name: string }[] | null;
};

const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function CustomersSection() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [listCursor, setListCursor] = useState<string | null>(null);
  const [hasMoreCustomers, setHasMoreCustomers] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [historyCursor, setHistoryCursor] = useState<string | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [profile, setProfile] = useState({ fullName: "", email: "", phone: "" });
  const [listBusy, setListBusy] = useState(false);
  const [detailBusy, setDetailBusy] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setListBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        const response = await fetch(`/api/admin/customers?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os clientes.");
        if (!active) return;
        setCustomers(data.customers);
        setListCursor(data.nextCursor ?? null);
        setHasMoreCustomers(data.hasMore === true);
        setMessage("");
      } catch (error) {
        if (active && !controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Não foi possível carregar os clientes.");
      } finally {
        if (active) setListBusy(false);
      }
    }, search.trim() ? 220 : 0);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [search]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      setReservations([]);
      setHistoryCursor(null);
      setHasMoreHistory(false);
      return;
    }
    const controller = new AbortController();
    let active = true;
    setSelected(null);
    setReservations([]);
    setHistoryCursor(null);
    setHasMoreHistory(false);
    setDetailBusy(true);
    setMessage("");
    void fetch(`/api/admin/customers?id=${encodeURIComponent(selectedId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Não foi possível abrir a ficha do cliente.");
        if (!active) return;
        setSelected(data.customer);
        setProfile({ fullName: data.customer.full_name, email: data.customer.email ?? "", phone: data.customer.phone });
        setReservations(data.reservations);
        setHistoryCursor(data.nextCursor ?? null);
        setHasMoreHistory(data.hasMore === true);
      })
      .catch((error) => { if (active && !controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Não foi possível abrir a ficha do cliente."); })
      .finally(() => { if (active) setDetailBusy(false); });
    return () => { active = false; controller.abort(); };
  }, [selectedId]);

  const loadMoreCustomers = useCallback(async () => {
    if (!listCursor || listBusy) return;
    setListBusy(true);
    try {
      const params = new URLSearchParams({ cursor: listCursor });
      if (search.trim()) params.set("q", search.trim());
      const response = await fetch(`/api/admin/customers?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar mais clientes.");
      setCustomers((current) => [...current, ...data.customers]);
      setListCursor(data.nextCursor ?? null);
      setHasMoreCustomers(data.hasMore === true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar mais clientes.");
    } finally { setListBusy(false); }
  }, [listBusy, listCursor, search]);

  const loadMoreHistory = useCallback(async () => {
    if (!historyCursor || !selectedId || historyBusy) return;
    setHistoryBusy(true);
    try {
      const params = new URLSearchParams({ id: selectedId, cursor: historyCursor });
      const response = await fetch(`/api/admin/customers?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar mais reservas.");
      setReservations((current) => [...current, ...data.reservations]);
      setHistoryCursor(data.nextCursor ?? null);
      setHasMoreHistory(data.hasMore === true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar mais reservas.");
    } finally { setHistoryBusy(false); }
  }, [historyBusy, historyCursor, selectedId]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, ...profile }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar os dados do cliente.");
      setSelected(data.customer);
      setProfile({ fullName: data.customer.full_name, email: data.customer.email ?? "", phone: data.customer.phone });
      setCustomers((current) => current.map((customer) => customer.id === data.customer.id ? data.customer : customer));
      setMessage("Ficha do cliente atualizada. Os dados guardados nas reservas anteriores foram mantidos.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível guardar os dados do cliente.");
    } finally { setSaving(false); }
  }

  return <section className="space-y-5">
    <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Registo de clientes</p><h2 className="mt-1 font-serif text-2xl text-brown">Clientes</h2><p className="mt-1 max-w-3xl text-xs leading-relaxed text-stone">As reservas são agrupadas pelo telefone normalizado. Cada reserva conserva uma cópia dos contactos que o cliente forneceu naquele pedido.</p></div>
    {message && <p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(260px,.78fr)_minmax(0,1.5fr)]">
      <aside className="border-y border-sand-deep/70 bg-paper">
        <div className="border-b border-sand-deep/60 p-4"><label htmlFor="customer-search" className="text-xs text-stone">Pesquisar por nome, email ou telefone<input id="customer-search" name="customerSearch" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Escreva para pesquisar" className={field}/></label></div>
        <div className="divide-y divide-sand-deep/50">
          {customers.map((customer) => <button key={customer.id} type="button" onClick={() => setSelectedId(customer.id)} className={`block w-full px-4 py-4 text-left transition-colors hover:bg-ivory ${selectedId === customer.id ? "bg-palm/5" : "bg-paper"}`} aria-current={selectedId === customer.id ? "true" : undefined}>
            <span className="block truncate text-sm font-medium text-brown">{customer.full_name}</span><span className="mt-1 block text-xs text-stone">{customer.phone}</span>{customer.email && <span className="mt-1 block truncate text-xs text-stone">{customer.email}</span>}
          </button>)}
          {!customers.length && !listBusy && <p className="px-4 py-10 text-center text-sm text-stone">{search.trim() ? "Não foram encontrados clientes." : "Ainda não há clientes registados."}</p>}
          {listBusy && !customers.length && <p className="px-4 py-10 text-center text-sm text-stone">A carregar clientes…</p>}
        </div>
        {hasMoreCustomers && <div className="border-t border-sand-deep/50 p-3 text-center"><button type="button" disabled={listBusy} onClick={() => void loadMoreCustomers()} className="rounded border border-sand-deep px-4 py-2 text-xs text-brown disabled:opacity-50">{listBusy ? "A carregar…" : "Carregar mais clientes"}</button></div>}
      </aside>

      <div className="min-w-0">
        {!selectedId && <div className="grid min-h-64 place-items-center border border-dashed border-sand-deep bg-paper px-6 text-center text-sm text-stone">Selecione um cliente para consultar a ficha e o histórico de reservas.</div>}
        {selectedId && detailBusy && !selected && <div className="grid min-h-64 place-items-center border border-sand-deep bg-paper text-sm text-stone">A abrir ficha…</div>}
        {selected && <div className="space-y-5">
          <form onSubmit={saveProfile} className="border border-sand-deep/80 bg-paper p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Contacto atual</p><h3 className="mt-1 font-serif text-xl text-brown">{selected.full_name}</h3></div><p className="text-[10px] text-stone">Cliente desde {formatDate(selected.created_at)}</p></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs text-stone">Nome<input name="fullName" autoComplete="name" required minLength={2} maxLength={160} value={profile.fullName} onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))} className={field}/></label><label className="text-xs text-stone">Telefone<input name="phone" autoComplete="tel" required minLength={4} maxLength={60} value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} className={field}/></label><label className="text-xs text-stone sm:col-span-2">Email, opcional<input name="email" autoComplete="email" type="email" maxLength={200} value={profile.email} onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))} className={field}/></label></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] text-stone">Alterar estes contactos não modifica o histórico original das reservas.</p><button disabled={saving || !profile.fullName.trim() || !profile.phone.trim()} className="min-h-10 rounded bg-palm px-4 py-2 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{saving ? "A guardar…" : "Guardar ficha"}</button></div>
          </form>

          <section className="border-y border-sand-deep/70 bg-paper">
            <div className="flex flex-wrap items-end justify-between gap-2 px-4 py-4 sm:px-5"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Registos originais</p><h3 className="mt-1 font-serif text-xl text-brown">Histórico de reservas</h3></div><span className="text-xs text-stone">{reservations.length} {reservations.length === 1 ? "reserva carregada" : "reservas carregadas"}</span></div>
            <div className="divide-y divide-sand-deep/50">
              {reservations.map((reservation) => <article key={reservation.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-medium text-brown">{roomName(reservation.rooms)} · {reservation.booking_code}</p><p className="mt-1 text-xs text-stone">{modeName(reservation.stay_modes, reservation.stay_mode)} · {formatPeriod(reservation.stay_period)} · {reservation.guest_count} {reservation.guest_count === 1 ? "hóspede" : "hóspedes"}</p></div><span className="rounded-full bg-sand/70 px-2.5 py-1 text-[10px] text-stone">{statusLabel(reservation.status)}</span></div>
                <p className="mt-3 border-l border-sand-deep pl-3 text-[11px] leading-relaxed text-stone">Dados fornecidos neste pedido: {reservation.guest_name} · {reservation.guest_phone}{reservation.guest_email ? ` · ${reservation.guest_email}` : ""}</p>
              </article>)}
              {!reservations.length && !detailBusy && <p className="px-4 py-8 text-center text-sm text-stone">Ainda não há reservas ligadas a este cliente.</p>}
              {detailBusy && !reservations.length && <p className="px-4 py-8 text-center text-sm text-stone">A carregar histórico…</p>}
            </div>
            {hasMoreHistory && <div className="border-t border-sand-deep/50 p-3 text-center"><button type="button" disabled={historyBusy} onClick={() => void loadMoreHistory()} className="rounded border border-sand-deep px-4 py-2 text-xs text-brown disabled:opacity-50">{historyBusy ? "A carregar…" : "Carregar reservas anteriores"}</button></div>}
          </section>
        </div>}
      </div>
    </div>
  </section>;
}

function roomName(value: Reservation["rooms"]) {
  return Array.isArray(value) ? value[0]?.name ?? "Quarto" : value?.name ?? "Quarto";
}

function modeName(value: Reservation["stay_modes"], slug: string) {
  const name = Array.isArray(value) ? value[0]?.name : value?.name;
  return name ?? ({ "2h": "2 horas", noturna: "Noturna", "24h": "24 horas" } as Record<string, string>)[slug] ?? slug;
}

function formatPeriod(value: string) {
  const bounds = value.replace(/^[[(]/, "").replace(/[)\]]$/, "").split(",").map((part) => part.replace(/^"|"$/g, "").trim());
  return `${formatDateTime(bounds[0])} — ${formatDateTime(bounds[1])}`;
}

function formatDateTime(value: string | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "medium" }).format(date);
}

function statusLabel(status: string) {
  return ({ pending: "Pendente", confirmed: "Confirmada", rejected: "Rejeitada", cancelled: "Cancelada", expired: "Expirada" } as Record<string, string>)[status] ?? status;
}
