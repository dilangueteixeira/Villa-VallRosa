"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { formatKz } from "@/lib/format";

type PaymentMethod = { id: string; name: string; is_active: boolean; created_at: string; updated_at: string };
type ReservationOption = { id: string; booking_code: string; guest_name: string; guest_phone: string; status: string; rooms?: { name: string } | { name: string }[] | null };
type Payment = {
  id: string;
  reservation_id: string;
  payment_method_id: string;
  payment_method_name: string;
  amount_kz: number;
  reference: string | null;
  status: "recorded" | "verified" | "voided";
  recorded_by_email: string;
  recorded_by_role: string;
  verified_by_email: string | null;
  verified_at: string | null;
  voided_by_email: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  reservations?: { booking_code: string; guest_name: string; guest_phone: string; rooms?: { name: string } | { name: string }[] | null } | null;
};

const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function PaymentsSection({ focusPaymentId = "" }: { focusPaymentId?: string }) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [reservationOptions, setReservationOptions] = useState<ReservationOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [reservationQuery, setReservationQuery] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [methodId, setMethodId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [newMethodName, setNewMethodName] = useState("");
  const [voidPaymentId, setVoidPaymentId] = useState("");
  const [voidReason, setVoidReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (focusPaymentId) params.set("id", focusPaymentId);
      if (statusFilter) params.set("status", statusFilter);
      const response = await fetch(`/api/admin/payments?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os pagamentos.");
      setPayments(data.payments);
      setTotal(data.total);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar os pagamentos.");
    } finally { setLoading(false); }
  }, [page, statusFilter, focusPaymentId]);

  useEffect(() => {
    if (!focusPaymentId || !payments.some((payment) => payment.id === focusPaymentId)) return;
    document.getElementById(`payment-${focusPaymentId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusPaymentId, payments]);

  const loadMethods = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/payment-methods", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os métodos.");
      setMethods(data.methods);
      setMethodId((current) => current && data.methods.some((method: PaymentMethod) => method.id === current && method.is_active)
        ? current : data.methods.find((method: PaymentMethod) => method.is_active)?.id ?? "");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar os métodos.");
    }
  }, []);

  useEffect(() => { void loadPayments(); }, [loadPayments]);
  useEffect(() => { void loadMethods(); }, [loadMethods]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ page: "1" });
        if (reservationQuery.trim()) params.set("q", reservationQuery.trim());
        const response = await fetch(`/api/admin/reservations?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Não foi possível procurar reservas.");
        if (active) setReservationOptions(data.reservations);
      } catch (error) {
        if (active && !controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Não foi possível procurar reservas.");
      }
    }, reservationQuery.trim() ? 200 : 0);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [reservationQuery]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountKz = Number(amount);
    if (!reservationId || !methodId || !Number.isSafeInteger(amountKz) || amountKz <= 0) {
      setMessage("Selecione uma reserva e um método, e indique um valor inteiro maior que zero.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId, methodId, amountKz, reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível registar o pagamento.");
      setAmount("");
      setReference("");
      setReservationId("");
      setPage(1);
      setStatusFilter("");
      setMessage("Pagamento registado. Continua pendente até ser verificado no painel.");
      await loadPayments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível registar o pagamento.");
    } finally { setBusy(false); }
  }

  async function updatePayment(payment: Payment, status: "verified" | "voided", reason = "") {
    setBusyId(payment.id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: payment.id, status, reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível atualizar o pagamento.");
      setVoidPaymentId("");
      setVoidReason("");
      setMessage(status === "verified" ? "Pagamento verificado." : "Pagamento anulado com o motivo registado.");
      await loadPayments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível atualizar o pagamento.");
    } finally { setBusyId(""); }
  }

  async function createMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newMethodName.trim();
    if (name.length < 2 || name.length > 80) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível criar o método.");
      setNewMethodName("");
      await loadMethods();
      setMethodId(data.method.id);
      setMessage("Método de pagamento adicionado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível criar o método.");
    } finally { setBusy(false); }
  }

  async function toggleMethod(method: PaymentMethod) {
    setBusyId(method.id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: method.id, name: method.name, isActive: !method.is_active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível atualizar o método.");
      await loadMethods();
      setMessage(method.is_active ? "Método desativado; o histórico dos pagamentos mantém o nome usado." : "Método reativado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível atualizar o método.");
    } finally { setBusyId(""); }
  }

  const visiblePayments = payments.filter((payment) => {
    const query = paymentSearch.trim().toLocaleLowerCase("pt-PT");
    const reservation = payment.reservations;
    const searchable = `${reservation?.booking_code ?? ""} ${reservation?.guest_name ?? ""} ${reservation?.guest_phone ?? ""} ${payment.payment_method_name} ${payment.reference ?? ""}`.toLocaleLowerCase("pt-PT");
    return searchable.includes(query);
  });
  const pageCount = Math.max(1, Math.ceil(total / 25));

  return <section className="space-y-5">
    <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Registo financeiro</p><h2 className="mt-1 font-serif text-2xl text-brown">Pagamentos</h2><p className="mt-1 max-w-3xl text-xs leading-relaxed text-stone">Registe e verifique pagamentos associados às reservas. Este painel não recolhe números de cartões, PIN ou credenciais bancárias.</p></div>
    {message && <p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}

    <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-5">
        <form onSubmit={submitPayment} className="border border-sand-deep/80 bg-paper p-4 sm:p-5">
          <p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Novo registo</p><h3 className="mt-1 font-serif text-xl text-brown">Associar pagamento a uma reserva</h3>
          <div className="mt-4 space-y-3">
            <label className="block text-xs text-stone">Pesquisar reserva por código, cliente ou telefone<input name="reservationSearch" type="search" value={reservationQuery} onChange={(event) => { setReservationQuery(event.target.value); setReservationId(""); }} placeholder="Ex.: código da reserva ou nome" className={field}/></label>
            <label className="block text-xs text-stone">Reserva<select name="reservationId" required value={reservationId} onChange={(event) => setReservationId(event.target.value)} className={field}><option value="">Selecionar reserva</option>{reservationOptions.map((item) => <option key={item.id} value={item.id}>{item.booking_code} · {item.guest_name} · {statusLabel(item.status)}</option>)}</select></label>
            <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-stone">Valor (Kz)<input name="amountKz" required type="number" min="1" step="1" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} className={field}/></label><label className="text-xs text-stone">Método<select name="methodId" required value={methodId} onChange={(event) => setMethodId(event.target.value)} className={field} disabled={!methods.some((method) => method.is_active)}><option value="">{methods.some((method) => method.is_active) ? "Selecionar método" : "Configure um método"}</option>{methods.filter((method) => method.is_active).map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}</select></label></div>
            <label className="block text-xs text-stone">Referência, opcional<input name="paymentReference" maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Código curto da operação" className={field}/><span className="mt-1 block text-[10px] text-stone">Não introduza número de cartão, PIN, palavra-passe ou dados bancários.</span></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-xs text-[10px] leading-relaxed text-stone">O registo fica pendente. Só a verificação no painel altera o estado para verificado.</p><button disabled={busy || !methods.some((method) => method.is_active)} className="min-h-10 rounded bg-palm px-4 py-2 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{busy ? "A guardar…" : "Registar pagamento"}</button></div>
        </form>

        <section className="border-y border-sand-deep/70 bg-paper p-4 sm:p-5">
          <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Configuração</p><h3 className="mt-1 font-serif text-xl text-brown">Métodos de pagamento</h3><p className="mt-1 text-[10px] leading-relaxed text-stone">Adicione os métodos que o resort utiliza. Desative os antigos para preservar o histórico.</p></div>
          <form onSubmit={createMethod} className="mt-4 flex gap-2"><label className="sr-only" htmlFor="new-payment-method">Nome do método</label><input id="new-payment-method" name="newPaymentMethod" required minLength={2} maxLength={80} value={newMethodName} onChange={(event) => setNewMethodName(event.target.value)} placeholder="Nome do método" className={`${field} mt-0`}/><button disabled={busy || newMethodName.trim().length < 2} className="shrink-0 rounded border border-sand-deep px-3 text-xs text-brown disabled:opacity-50">Adicionar</button></form>
          <div className="mt-3 divide-y divide-sand-deep/50 border-y border-sand-deep/50">{methods.map((method) => <div key={method.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-xs font-medium text-brown">{method.name}</p><p className="mt-0.5 text-[10px] text-stone">{method.is_active ? "Ativo para novos registos" : "Inativo; disponível no histórico"}</p></div><button type="button" disabled={busyId === method.id} onClick={() => void toggleMethod(method)} className={`rounded border px-3 py-1.5 text-[10px] ${method.is_active ? "border-sand-deep text-stone" : "border-palm/30 text-palm"}`}>{busyId === method.id ? "A guardar…" : method.is_active ? "Desativar" : "Reativar"}</button></div>)}{!methods.length && <p className="py-5 text-center text-xs text-stone">Ainda não há métodos configurados.</p>}</div>
        </section>
      </div>

      <section className="min-w-0 border-y border-sand-deep/70 bg-paper">
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-4 sm:px-5"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Movimentos</p><h3 className="mt-1 font-serif text-xl text-brown">Histórico de pagamentos</h3><p className="mt-1 text-xs text-stone">{total} registos · páginas de 25</p></div><div className="flex flex-wrap gap-2"><label className="sr-only" htmlFor="payment-search">Pesquisar pagamentos nesta página</label><input id="payment-search" name="paymentSearch" type="search" value={paymentSearch} onChange={(event) => setPaymentSearch(event.target.value)} placeholder="Pesquisar nesta página" className="min-h-9 rounded border border-sand-deep bg-paper px-3 text-xs"/><label className="sr-only" htmlFor="payment-status-filter">Filtrar por estado</label><select id="payment-status-filter" name="paymentStatus" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="min-h-9 rounded border border-sand-deep bg-paper px-2 text-xs"><option value="">Todos os estados</option><option value="recorded">Registado</option><option value="verified">Verificado</option><option value="voided">Anulado</option></select></div></div>
        {loading && !payments.length && <p className="px-4 py-12 text-center text-sm text-stone">A carregar pagamentos…</p>}
        {!loading && !visiblePayments.length && <p className="px-4 py-12 text-center text-sm text-stone">{payments.length ? "Nenhum pagamento corresponde à pesquisa nesta página." : "Ainda não há pagamentos registados."}</p>}
        <div className="divide-y divide-sand-deep/50">
          {visiblePayments.map((payment) => {
            const booking = payment.reservations;
            return <article id={`payment-${payment.id}`} key={payment.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-medium text-brown">{booking?.booking_code ?? "Reserva"} · {booking?.guest_name ?? "Cliente"}</p><p className="mt-1 text-xs text-stone">{roomName(booking?.rooms)} · {payment.payment_method_name} · {formatDate(payment.created_at)}</p></div><div className="text-right"><p className="font-serif text-lg text-palm">{formatKz(payment.amount_kz, "pt")}</p><span className={`inline-block rounded-full px-2.5 py-1 text-[10px] ${payment.status === "verified" ? "bg-palm-faint text-palm" : payment.status === "voided" ? "bg-terracotta/10 text-terracotta" : "bg-sand/70 text-stone"}`}>{statusLabel(payment.status)}</span></div></div>
              <div className="mt-3 grid gap-2 text-[10px] text-stone sm:grid-cols-2"><p>Registado por {payment.recorded_by_email} · {formatDate(payment.created_at)}</p>{payment.reference && <p>Referência: {payment.reference}</p>}{payment.verified_by_email && <p>Verificado por {payment.verified_by_email}{payment.verified_at ? ` · ${formatDate(payment.verified_at)}` : ""}</p>}{payment.voided_by_email && <p>Anulado por {payment.voided_by_email}{payment.voided_at ? ` · ${formatDate(payment.voided_at)}` : ""}</p>}</div>
              {payment.status === "voided" && payment.void_reason && <p className="mt-2 border-l border-terracotta/50 pl-2 text-xs text-stone">Motivo da anulação: {payment.void_reason}</p>}
              {payment.status !== "voided" && <div className="mt-3 flex flex-wrap gap-2 border-t border-sand-deep/50 pt-3">{payment.status === "recorded" && <button type="button" disabled={busyId === payment.id} onClick={() => void updatePayment(payment, "verified")} className="rounded bg-palm px-3 py-2 text-xs text-white disabled:opacity-50">{busyId === payment.id ? "A guardar…" : "Verificar pagamento"}</button>}{voidPaymentId !== payment.id && <button type="button" disabled={busyId === payment.id} onClick={() => { setVoidPaymentId(payment.id); setVoidReason(""); }} className="rounded border border-terracotta/40 px-3 py-2 text-xs text-terracotta">Anular</button>}</div>}
              {voidPaymentId === payment.id && payment.status !== "voided" && <form onSubmit={(event) => { event.preventDefault(); void updatePayment(payment, "voided", voidReason); }} className="mt-3 grid gap-2 border-l-2 border-terracotta/50 pl-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"><label className="text-[10px] text-stone sm:col-span-3">Motivo da anulação<textarea name={`voidReason-${payment.id}`} required minLength={3} maxLength={500} rows={2} value={voidReason} onChange={(event) => setVoidReason(event.target.value)} className={field}/></label><button disabled={busyId === payment.id || voidReason.trim().length < 3} className="rounded bg-terracotta px-3 py-2 text-xs text-white disabled:opacity-50">Confirmar anulação</button><button type="button" disabled={busyId === payment.id} onClick={() => { setVoidPaymentId(""); setVoidReason(""); }} className="rounded border border-sand-deep px-3 py-2 text-xs text-stone">Voltar</button></form>}
            </article>;
          })}
        </div>
        {total > 25 && <div className="flex items-center justify-between border-t border-sand-deep/60 px-4 py-3 text-xs text-stone sm:px-5"><span>{page} / {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Anterior</button><button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded border border-sand-deep px-3 py-1.5 disabled:opacity-40">Seguinte</button></div></div>}
      </section>
    </div>
  </section>;
}

function roomName(value: ReservationOption["rooms"] | Payment["reservations"]) {
  const rooms = Array.isArray(value) ? value : value && "rooms" in value ? value.rooms : value;
  return Array.isArray(rooms) ? rooms[0]?.name ?? "Quarto" : rooms?.name ?? "Quarto";
}

function statusLabel(status: string) {
  return ({ pending: "Pendente", confirmed: "Confirmada", rejected: "Rejeitada", cancelled: "Cancelada", expired: "Expirada", recorded: "Registado", verified: "Verificado", voided: "Anulado" } as Record<string, string>)[status] ?? status;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "medium", timeStyle: "short" }).format(date);
}
