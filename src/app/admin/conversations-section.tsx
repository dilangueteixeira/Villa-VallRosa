"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type ContactLink = "reservation" | "customer";
type CustomerOption = { id: string; full_name: string; phone: string };
type ReservationOption = { id: string; booking_code: string; guest_name: string; guest_phone: string; rooms?: { name: string } | { name: string }[] | null };
type ContactLog = {
  id: string;
  customer_id: string | null;
  reservation_id: string | null;
  channel: "phone" | "whatsapp" | "email" | "in_person" | "other";
  direction: "incoming" | "outgoing" | "internal";
  subject: string | null;
  note: string;
  occurred_at: string;
  created_by_email: string;
  created_by_role: "admin" | "staff";
  customers?: { id: string; full_name: string; phone: string } | null;
  reservations?: { id: string; booking_code: string; guest_name: string; rooms?: { name: string } | null } | null;
};

const PAGE_SIZE = 25;
const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function ConversationsSection({ role }: { role: "admin" | "staff" }) {
  const [logs, setLogs] = useState<ContactLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [linkType, setLinkType] = useState<ContactLink>("reservation");
  const [linkSearch, setLinkSearch] = useState("");
  const [linkId, setLinkId] = useState("");
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [reservations, setReservations] = useState<ReservationOption[]>([]);
  const [channel, setChannel] = useState<ContactLog["channel"]>("phone");
  const [direction, setDirection] = useState<ContactLog["direction"]>("incoming");
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [occurredAt, setOccurredAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { setOccurredAt(currentLuandaDateTime()); }, []);

  const loadLogs = useCallback(async (nextPage = 1, nextSearch = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) });
      if (nextSearch.trim()) params.set("q", nextSearch.trim());
      const response = await fetch(`/api/admin/conversations?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os registos de contacto.");
      setLogs(data.conversations);
      setTotal(data.total);
      setPage(data.page);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar os registos de contacto.");
    } finally { setLoading(false); }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadLogs(1, search); }, search.trim() ? 200 : 0);
    return () => window.clearTimeout(timer);
  }, [loadLogs, search]);

  useEffect(() => {
    if (linkType === "customer" && role !== "admin") return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const endpoint = linkType === "customer" ? "/api/admin/customers" : "/api/admin/reservations";
        const params = new URLSearchParams();
        if (linkSearch.trim()) params.set("q", linkSearch.trim());
        const response = await fetch(`${endpoint}?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Não foi possível procurar o registo associado.");
        if (!active) return;
        if (linkType === "customer") setCustomers(data.customers ?? []);
        else setReservations(data.reservations ?? []);
      } catch (error) {
        if (active && !controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Não foi possível procurar o registo associado.");
      }
    }, linkSearch.trim() ? 200 : 0);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [linkType, linkSearch, role]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!linkId) { setMessage("Selecione um cliente ou uma reserva para associar a nota."); return; }
    setSaving(true);
    setMessage("");
    try {
      const occurredDate = new Date(`${occurredAt}:00+01:00`);
      const response = await fetch("/api/admin/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: linkType === "customer" ? linkId : null,
          reservationId: linkType === "reservation" ? linkId : null,
          channel, direction, subject, note,
          occurredAt: occurredDate.toISOString(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar o registo de contacto.");
      setSubject(""); setNote(""); setLinkId(""); setLinkSearch(""); setOccurredAt(currentLuandaDateTime());
      setPage(1); setSearch("");
      await loadLogs(1, "");
      setMessage("Registo de contacto guardado no histórico.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível guardar o registo de contacto.");
    } finally { setSaving(false); }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return <section className="space-y-5">
    <header>
      <p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Comunicação da equipa</p>
      <h2 className="mt-1 font-serif text-2xl text-brown">Conversas e contactos</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone">Registe contactos recebidos, enviados ou notas internas associados a clientes e reservas. O WhatsApp é identificado apenas como canal manual; não existe captura automática de mensagens.</p>
    </header>
    {message && <p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}

    <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,.8fr)_minmax(0,1.2fr)]">
      <form onSubmit={submit} className="space-y-4 border border-sand-deep/80 bg-paper p-4 sm:p-5">
        <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Novo registo</p><h3 className="mt-1 font-serif text-xl text-brown">Adicionar contacto ou nota</h3></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-stone">Associar a
            <select name="linkType" value={linkType} onChange={(event) => { setLinkType(event.target.value as ContactLink); setLinkId(""); setLinkSearch(""); }} className={field}>
              <option value="reservation">Reserva</option>
              {role === "admin" && <option value="customer">Cliente</option>}
            </select>
          </label>
          <label className="text-xs text-stone">Canal
            <select name="channel" value={channel} onChange={(event) => setChannel(event.target.value as ContactLog["channel"])} className={field}>
              <option value="phone">Telefone</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="in_person">Presencial</option><option value="other">Outro</option>
            </select>
          </label>
        </div>
        <label className="block text-xs text-stone">Pesquisar {linkType === "reservation" ? "reserva por código, nome ou telefone" : "cliente por nome, email ou telefone"}
          <input name="linkedSearch" type="search" value={linkSearch} onChange={(event) => { setLinkSearch(event.target.value); setLinkId(""); }} placeholder={linkType === "reservation" ? "Ex.: código da reserva" : "Ex.: nome do cliente"} className={field}/>
        </label>
        <label className="block text-xs text-stone">{linkType === "reservation" ? "Reserva" : "Cliente"}
          <select name="linkedRecord" required value={linkId} onChange={(event) => setLinkId(event.target.value)} className={field}>
            <option value="">Selecionar {linkType === "reservation" ? "reserva" : "cliente"}</option>
            {linkType === "reservation" ? reservations.map((item) => <option key={item.id} value={item.id}>{item.booking_code} · {item.guest_name} · {roomName(item.rooms)}</option>) : customers.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.phone}</option>)}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-stone">Tipo de registo
            <select name="direction" value={direction} onChange={(event) => setDirection(event.target.value as ContactLog["direction"])} className={field}>
              <option value="incoming">Contacto recebido</option><option value="outgoing">Contacto efetuado</option><option value="internal">Nota interna</option>
            </select>
          </label>
          <label className="text-xs text-stone">Data e hora do contacto (Luanda)
            <input name="occurredAt" type="datetime-local" required value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} className={field}/>
          </label>
        </div>
        <label className="block text-xs text-stone">Assunto, opcional
          <input name="subject" maxLength={160} value={subject} onChange={(event) => setSubject(event.target.value)} className={field}/>
        </label>
        <label className="block text-xs text-stone">Nota operacional
          <textarea name="note" required minLength={1} maxLength={4000} rows={5} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Resumo do contacto ou informação necessária à equipa" className={field}/>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xs text-[10px] leading-relaxed text-stone">Não inclua palavras-passe, dados de cartão ou credenciais. Os registos são preservados; correções devem ser acrescentadas como nova nota.</p><button disabled={saving || !linkId || !note.trim() || !occurredAt} className="min-h-10 rounded bg-palm px-4 py-2 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{saving ? "A guardar…" : "Guardar registo"}</button></div>
      </form>

      <section className="min-w-0 border-y border-sand-deep/70 bg-paper">
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-4 sm:px-5"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Histórico</p><h3 className="mt-1 font-serif text-xl text-brown">Contactos registados</h3><p className="mt-1 text-xs text-stone">{total} registos · páginas de {PAGE_SIZE}</p></div><label className="w-full max-w-xs text-xs text-stone">Pesquisar assunto ou nota<input name="conversationSearch" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Pesquisar no histórico" className="mt-1 min-h-9 w-full rounded border border-sand-deep bg-paper px-3 text-xs"/></label></div>
        {loading && !logs.length && <p className="px-4 py-12 text-center text-sm text-stone">A carregar o histórico…</p>}
        {!loading && !logs.length && <p className="px-4 py-12 text-center text-sm text-stone">{search.trim() ? "Nenhum registo corresponde à pesquisa." : "Ainda não há contactos registados."}</p>}
        <div className="divide-y divide-sand-deep/50">
          {logs.map((item) => {
            const linkedLabel = item.reservations?.booking_code
              ? `Reserva ${item.reservations.booking_code} · ${item.reservations.guest_name}`
              : item.customers ? `Cliente ${item.customers.full_name} · ${item.customers.phone}` : "Registo associado";
            return <article key={item.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-medium text-brown">{linkedLabel}</p><p className="mt-1 text-[11px] text-stone">{channelLabel(item.channel)} · {directionLabel(item.direction)}{item.reservations?.rooms?.name ? ` · ${item.reservations.rooms.name}` : ""}</p></div><time dateTime={item.occurred_at} className="text-[10px] text-stone">{formatDate(item.occurred_at)}</time></div>
              {item.subject && <h4 className="mt-3 text-xs font-medium text-ink">{item.subject}</h4>}
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-stone">{item.note}</p>
              <p className="mt-3 text-[10px] text-stone">Registado por {item.created_by_email} · {item.created_by_role === "admin" ? "Administrador" : "Operações"}</p>
            </article>;
          })}
        </div>
        {total > PAGE_SIZE && <div className="flex items-center justify-between border-t border-sand-deep/60 px-4 py-3 text-xs text-stone sm:px-5"><span>{page} / {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => void loadLogs(page - 1)} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Anterior</button><button type="button" disabled={page >= pageCount || loading} onClick={() => void loadLogs(page + 1)} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Seguinte</button></div></div>}
      </section>
    </div>
  </section>;
}

function currentLuandaDateTime() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "medium", timeStyle: "short" }).format(date);
}

function channelLabel(value: ContactLog["channel"]) {
  return ({ phone: "Telefone", whatsapp: "WhatsApp", email: "Email", in_person: "Presencial", other: "Outro" } as const)[value];
}

function directionLabel(value: ContactLog["direction"]) {
  return ({ incoming: "Recebido", outgoing: "Efetuado", internal: "Nota interna" } as const)[value];
}

function roomName(value: ReservationOption["rooms"]) {
  return Array.isArray(value) ? value[0]?.name ?? "Quarto" : value?.name ?? "Quarto";
}
