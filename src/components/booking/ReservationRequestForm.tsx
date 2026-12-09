"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { RoomCatalogItem, StayMode } from "@/config/tariff";
import { formatKz } from "@/lib/format";
import { DateRangeCalendar } from "@/components/booking/BookingExperience";

const field = "mt-2 min-h-12 w-full rounded-xs border border-sand-deep/80 bg-paper px-4 text-sm text-ink focus:border-gold focus:ring-1 focus:ring-gold";

function localDate(daysFromNow: number) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = new Date(`${parts.find(p => p.type === "year")?.value}-${parts.find(p => p.type === "month")?.value}-${parts.find(p => p.type === "day")?.value}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + daysFromNow);
  return value.toISOString().slice(0, 10);
}

function plusDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

type AvailableRoom = { id: string };
type AvailabilityState = "idle" | "checking" | "available" | "unavailable";

export function ReservationRequestForm({ locale, rooms, stayModes, initialRoomId }: { locale: Locale; rooms: RoomCatalogItem[]; stayModes: StayMode[]; initialRoomId?: string }) {
  const english = locale === "en";
  const availableRooms = rooms.filter(room => room.is_bookable && room.operational_status === "operational").slice(0, 1);
  const [roomId] = useState(initialRoomId && availableRooms.some(room => room.id === initialRoomId) ? initialRoomId : availableRooms[0]?.id ?? "");
  const [mode, setMode] = useState(stayModes[0]?.slug ?? "2h");
  const [arrival, setArrival] = useState(() => localDate(2));
  const [departure, setDeparture] = useState(() => localDate(3));
  const [startTime, setStartTime] = useState("10:00");
  const [guests, setGuests] = useState("1");
  const [availability, setAvailability] = useState<AvailabilityState>("idle");
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [status, setStatus] = useState("");
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [requestKey, setRequestKey] = useState("");
  const selectedRoom = availableRooms.find(room => room.id === roomId);
  const selectedMode = stayModes.find(item => item.slug === mode) ?? stayModes[0];
  const nights = Math.max(1, Math.round((Date.parse(`${departure}T12:00:00Z`) - Date.parse(`${arrival}T12:00:00Z`)) / 86400000));
  const price = useMemo(() => (selectedMode?.priceKz ?? 0) * (mode === "24h" ? nights : 1), [selectedMode?.priceKz, mode, nights]);
  const words = english ? {
    mode: "Stay type", arrival: "Check-in", departure: "Check-out", time: "Start time", guests: "Guests", name: "Full name", phone: "Phone", email: "Email for reservation updates", notes: "Notes (optional)", total: "Estimated price", check: "Check availability", checking: "Checking…", continue: "Continue", back: "Change dates or stay type", submit: "Send booking request", sending: "Sending…", notice: "The request does not confirm a reservation. The team will review availability. We will use this email to send you updates about the request.", success: "Your request is registered. The team will check availability and send updates by email.", error: "We could not send the request. Check the dates and try again.", noRooms: "There are currently no rooms available to book.", invalidDates: "Check-out must be after check-in.", invalidAvailability: "We could not check availability right now. Please try again.", unavailable: "This room is occupied or unavailable for the selected dates. Change your dates or stay type and check again.", available: "The room is available for these dates. Continue to your details.", required: "Please enter your name, phone number and email.", rate: "per 24-hour period", selected: "Selected stay", stepStay: "Stay details", stepGuest: "Your details",
  } : {
    mode: "Modalidade", arrival: "Data de entrada", departure: "Data de saída", time: "Hora de entrada", guests: "Hóspedes", name: "Nome completo", phone: "Telefone", email: "Email para atualizações da reserva", notes: "Observações (opcional)", total: "Preço estimado", check: "Verificar disponibilidade", checking: "A verificar…", continue: "Continuar", back: "Alterar datas ou modalidade", submit: "Enviar pedido de reserva", sending: "A enviar…", notice: "O pedido não confirma uma reserva. A equipa irá verificar a disponibilidade. Usaremos este email para enviar atualizações sobre o pedido.", success: "O pedido foi registado. A equipa verificará a disponibilidade e enviará atualizações por email.", error: "Não foi possível enviar o pedido. Verifique as datas e tente novamente.", noRooms: "De momento, não há quartos disponíveis para reserva.", invalidDates: "A data de saída tem de ser posterior à entrada.", invalidAvailability: "Não foi possível verificar a disponibilidade. Tente novamente.", unavailable: "O quarto está ocupado ou indisponível nas datas escolhidas. Altere as datas ou a modalidade e volte a verificar.", available: "O quarto está disponível nestas datas. Continue para os seus dados.", required: "Indique o seu nome, telefone e email.", rate: "por período de 24 horas", selected: "Estadia selecionada", stepStay: "Detalhes da estadia", stepGuest: "Os seus dados",
  };

  function clearAvailability() {
    setAvailability("idle");
    setAvailabilityMessage("");
    setStatus("");
    setRequestKey("");
  }

  function getStayRange() {
    const startClock = mode === "noturna" ? "22:00" : mode === "24h" ? "12:00" : startTime;
    const startAt = new Date(`${arrival}T${startClock}:00+01:00`).toISOString();
    const endAt = mode === "24h" ? new Date(`${departure}T12:00:00+01:00`).toISOString() : undefined;
    return { startAt, endAt };
  }

  async function checkAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "24h" && departure <= arrival) {
      setAvailability("unavailable");
      setAvailabilityMessage(words.invalidDates);
      return;
    }
    const { startAt, endAt } = getStayRange();
    setChecking(true);
    setAvailability("idle");
    setAvailabilityMessage("");
    setStatus("");
    try {
      const query = new URLSearchParams({ startAt, stayMode: mode, guestCount: guests });
      if (endAt) query.set("endAt", endAt);
      const response = await fetch(`/api/availability?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(String(result.error ?? ""));
      const matches = (result.rooms as AvailableRoom[]).some(room => room.id === roomId);
      setAvailability(matches ? "available" : "unavailable");
      setAvailabilityMessage(matches ? words.available : words.unavailable);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setAvailability("unavailable");
      setAvailabilityMessage(message.toLowerCase().includes("24 hours ahead")
        ? (english ? "Choose a check-in at least 24 hours ahead." : "Escolha uma entrada com pelo menos 24 horas de antecedência.")
        : words.invalidAvailability);
    } finally {
      setChecking(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "24h" && departure <= arrival) { setStatus(words.invalidDates); return; }
    const data = new FormData(event.currentTarget);
    const { startAt, endAt } = getStayRange();
    const guestName = String(data.get("guestName") ?? "").trim();
    const guestPhone = String(data.get("guestPhone") ?? "").trim();
    const guestEmail = String(data.get("guestEmail") ?? "").trim();
    if (!guestName || !guestPhone || !guestEmail) { setStatus(words.required); return; }
    setSending(true); setStatus("");
    const idempotencyKey = requestKey || crypto.randomUUID();
    setRequestKey(idempotencyKey);
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestKey: idempotencyKey, roomId, startAt, ...(endAt ? { endAt } : {}), stayMode: mode, guestCount: Number(guests), guestName, guestPhone, guestEmail, guestNotes: data.get("guestNotes") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setStatus(`${words.success} ${english ? "Request code" : "Código do pedido"}: ${result.bookingCode}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("no longer available")) {
        setAvailability("unavailable");
        setAvailabilityMessage(words.unavailable);
        setStep(1);
      }
      setStatus(message.includes("no longer available")
        ? (english ? "The room is no longer available for those dates. Please change your dates and check again." : "O quarto deixou de estar disponível nessas datas. Altere as datas e volte a verificar.")
        : words.error);
    } finally { setSending(false); }
  }

  if (!availableRooms.length) return <p className="border border-sand-deep bg-paper p-6 text-sm text-stone">{words.noRooms}</p>;

  return <div id="pedido" className="space-y-6 border border-sand-deep/80 bg-paper p-5 sm:p-8">
    <div className="flex flex-wrap gap-4 border-b border-sand-deep pb-4 text-xs font-meta uppercase tracking-wider text-stone">
      <span className={step === 1 ? "text-gold" : ""}>01 · {words.stepStay}</span>
      <span aria-hidden="true">—</span>
      <span className={step === 2 ? "text-gold" : ""}>02 · {words.stepGuest}</span>
    </div>

    {step === 1 && <form onSubmit={checkAvailability} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{words.mode}<select name="stayMode" value={mode} disabled={!stayModes.length} onChange={event => { setMode(event.target.value); clearAvailability(); }} className={field}>{stayModes.map(item => <option key={item.slug} value={item.slug}>{item.name[locale]}</option>)}</select></label>
        {!stayModes.length && <p role="status" className="text-sm text-terracotta">{english ? "Online stay options are temporarily unavailable." : "As modalidades de estadia estão temporariamente indisponíveis."}</p>}
        <div className="sm:col-span-2"><DateRangeCalendar locale={locale} arrival={arrival} departure={departure} guests={Number(guests)} onChange={(nextArrival, nextDeparture) => { setArrival(nextArrival); setDeparture(nextDeparture ?? plusDays(nextArrival, 1)); clearAvailability(); }} title={english ? "Choose your dates" : "Escolha as datas"} fullyBooked={english ? "Fully booked" : "Sem quartos"} someBooked={english ? "Some rooms occupied" : "Alguns quartos ocupados"} free={english ? "Rooms available" : "Quartos disponíveis"} checkInLabel={words.arrival} checkOutLabel={words.departure} range={mode === "24h"}/></div>
        {mode === "24h" && <p className="-mt-3 text-xs text-stone sm:col-span-2">{english ? "Check-in is at 12:00 and check-out is at 12:00 on the selected departure date." : "A entrada é às 12:00 e a saída às 12:00 na data de saída selecionada."}</p>}
        {mode === "2h" ? <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{words.time}<input name="startTime" required type="time" value={startTime} onChange={event => { setStartTime(event.target.value); clearAvailability(); }} className={field}/><span className="mt-1 block text-xs normal-case tracking-normal text-stone">{english ? "The stay ends two hours after check-in." : "A estadia termina duas horas após a entrada."}</span></label> : mode === "noturna" ? <div className="flex items-end pb-3 text-sm text-stone">22:00 — 08:00 {english ? "the following day" : "do dia seguinte"}</div> : null}
        <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{words.guests}<input name="guestCount" required type="number" min={1} max={selectedRoom?.capacity ?? 20} value={guests} onChange={event => { setGuests(event.target.value); clearAvailability(); }} className={field}/></label>
      </div>
      <div className="border-y border-sand-deep py-4"><p className="text-xs font-meta uppercase tracking-wider text-stone">{words.total}</p><p className="mt-1 font-serif text-2xl text-gold">{formatKz(price, locale)}{mode === "24h" && <span className="ml-2 font-sans text-xs text-stone">· {nights} {english ? (nights === 1 ? "day" : "days") : (nights === 1 ? "dia" : "dias")}</span>}</p>{mode === "24h" && selectedMode && <><p className="mt-1 text-xs text-stone">{formatKz(selectedMode.priceKz, locale)} {words.rate}</p><p className="mt-2 text-sm text-palm-soft">{selectedMode.includes?.[locale]}</p></>}</div>
      <button disabled={checking || !stayModes.length} className="min-h-12 rounded-xs bg-ink px-6 text-xs font-meta font-medium uppercase tracking-wider text-ivory transition hover:bg-palm disabled:opacity-50">{checking ? words.checking : words.check}</button>
      {availabilityMessage && <p role="status" className={`border p-4 text-sm ${availability === "available" ? "border-palm/30 bg-palm-faint text-palm" : "border-sand-deep bg-ivory text-stone"}`}>{availabilityMessage}</p>}
      {availability === "available" && <button type="button" onClick={() => { setStep(2); setStatus(""); }} className="min-h-12 rounded-xs bg-palm px-6 text-xs font-meta font-medium uppercase tracking-wider text-white transition hover:bg-palm-soft">{words.continue}</button>}
    </form>}

    {step === 2 && <div className="space-y-6">
      <div className="border-b border-sand-deep pb-4"><p className="font-meta text-xs uppercase tracking-wider text-gold">{words.selected}</p><p className="mt-2 text-sm text-stone">{selectedMode?.name[locale] ?? words.mode} · {mode === "24h" ? `${arrival} 12:00 — ${departure} 12:00` : `${arrival}${mode === "noturna" ? " · 22:00 — 08:00" : ` · ${startTime}`}`}</p><p className="mt-1 font-serif text-xl text-gold">{formatKz(price, locale)}</p>{mode === "24h" && <p className="mt-1 text-sm text-palm-soft">{selectedMode?.includes?.[locale]}</p>}</div>
      <button type="button" onClick={() => { setStep(1); setStatus(""); }} className="text-sm text-gold underline underline-offset-4">{words.back}</button>
      <form onSubmit={submit} onChange={() => setRequestKey("")} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-meta uppercase tracking-wider text-brown">{words.name}<input name="guestName" required minLength={2} maxLength={160} autoComplete="name" className={field}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{words.phone}<input name="guestPhone" required minLength={4} maxLength={60} type="tel" autoComplete="tel" className={field}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{words.email}<input name="guestEmail" required maxLength={200} type="email" autoComplete="email" className={field}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{words.notes}<textarea name="guestNotes" maxLength={2000} rows={2} className={field}/></label></div>
        <p className="text-xs leading-relaxed text-stone">{words.notice}</p>
        {status && <p role="status" className="border border-sand-deep bg-ivory p-4 text-sm text-stone">{status}</p>}
        <button disabled={sending} className="min-h-12 rounded-xs bg-ink px-6 text-xs font-meta font-medium uppercase tracking-wider text-ivory transition hover:bg-palm disabled:opacity-50">{sending ? words.sending : words.submit}</button>
      </form>
    </div>}
  </div>;
}
