"use client";
import { roomLabel, roomPhoto } from "@/lib/room-display";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { formatKz } from "@/lib/format";
import type { Locale } from "@/i18n/config";
import Image from "next/image";

type AvailableRoom = {
  id: string; name: string; description: string | null; capacity: number | null;
  amenities: string[]; photos: string[]; price_kz: number; stay_start: string; stay_end: string;
};

const input = "mt-2 min-h-12 w-full rounded-xs border border-sand-deep/80 bg-paper px-4 text-sm text-ink shadow-2xs focus:border-gold focus:ring-1 focus:ring-gold";

export function BookingExperience({ locale }: { locale: Locale }) {
  const english = locale === "en";
  const [mode, setMode] = useState("noturna");
  const [date, setDate] = useState(() => addDays(luandaToday(), 2));
  const [endDate, setEndDate] = useState(() => addDays(luandaToday(), 3));
  const [time, setTime] = useState("10:00");
  const [guests, setGuests] = useState("1");
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestKey, setRequestKey] = useState("");
  const selected = useMemo(() => rooms.find((room) => room.id === selectedId), [rooms, selectedId]);
  const labels = english ? {
    mode: "Stay type", date: "Check-in date", time: "Start time", guests: "Guests", search: "Search availability", searching: "Searching…", checkOutDate: "Check-out date", calendarTitle: "Choose arrival and departure", fullyBooked: "Fully booked", someBooked: "Some rooms occupied", free: "Rooms available",
    timeHint: "A two-hour stay ends automatically two hours after check-in.", none: "No rooms are available for these dates and this stay type. Change your dates, time or stay type and search again.",
    results: "Available rooms", photo: "Photo to be provided", capacity: "Up to", guestsWord: "guests", choose: "Select this room", price: "Price for this stay", status: "Available for these dates",
    included: "Includes breakfast and pool access during opening hours.",
    name: "Full name", phone: "Phone", email: "Email for reservation updates", notes: "Notes (optional)", submit: "Send booking request", sending: "Sending…",
    selected: "Selected room", pending: "Your request is registered. The team will check availability and send updates by email.", error: "Availability could not be checked. Please try again shortly.", bookingError: "Could not send the request. Please try again.", required: "Please fill in your name, phone number and email.", room: "Room", modeNames: { "2h": "2-hour stay", noturna: "Overnight stay", "24h": "24-hour stay" }, checkIn: "Check-in", checkOut: "Check-out", noDescription: "No description available.", noResults: "No rooms match this search.", change: "Change search", roomsInPreparation: "Rooms being prepared are not bookable.", resultCode: "Request code", notice: "Submitting a request does not confirm a reservation. We will use this email to send you updates about the request.",
  } : {
    mode: "Modalidade da estadia", date: "Data de entrada", time: "Hora de início", guests: "Hóspedes", search: "Pesquisar disponibilidade", searching: "A pesquisar…", checkOutDate: "Data de saída", calendarTitle: "Escolha a entrada e a saída", fullyBooked: "Sem quartos", someBooked: "Alguns quartos ocupados", free: "Quartos disponíveis",
    timeHint: "A estadia de duas horas termina automaticamente duas horas depois da entrada.", none: "Não há quartos disponíveis para estas datas e modalidade. Altere as datas, o horário ou a modalidade e pesquise novamente.",
    results: "Quartos disponíveis", photo: "Fotografia por fornecer", capacity: "Até", guestsWord: "hóspedes", choose: "Selecionar este quarto", price: "Preço desta estadia", status: "Disponível para estas datas",
    included: "Inclui pequeno-almoço e utilização da piscina nos horários de funcionamento.",
    name: "Nome completo", phone: "Telefone", email: "Email para atualizações da reserva", notes: "Observações (opcional)", submit: "Enviar pedido de reserva", sending: "A enviar…",
    selected: "Quarto selecionado", pending: "O pedido foi registado. A equipa verificará a disponibilidade e enviará atualizações por email.", error: "Não foi possível consultar a disponibilidade. Tente novamente dentro de momentos.", bookingError: "Não foi possível enviar o pedido. Tente novamente.", required: "Indique o seu nome, telefone e email.", room: "Quarto", modeNames: { "2h": "Estadia de 2 horas", noturna: "Estadia noturna", "24h": "Estadia de 24 horas" }, checkIn: "Entrada", checkOut: "Saída", noDescription: "Sem descrição disponível.", noResults: "Nenhum quarto corresponde a esta pesquisa.", change: "Alterar pesquisa", roomsInPreparation: "Os quartos em preparação não estão disponíveis para reserva.", resultCode: "Código do pedido", notice: "O envio do pedido não confirma uma reserva. Usaremos este email para enviar atualizações sobre o pedido.",
  };
  const modeName = labels.modeNames[mode as keyof typeof labels.modeNames];

  async function searchAvailability(event?: FormEvent) {
    event?.preventDefault();
    setMessage(""); setSelectedId(""); setRequestKey(""); setSearching(true); setSearched(false);
    if (mode === "24h" && endDate <= date) { setMessage(english ? "Check-out must be after check-in." : "A saída tem de ser posterior à entrada."); setSearching(false); return; }
    const localStart = `${date}T${mode === "noturna" ? "22:00" : mode === "24h" ? "12:00" : time}:00+01:00`;
    try {
      const query = new URLSearchParams({ startAt: new Date(localStart).toISOString(), stayMode: mode, guestCount: guests });
      if (mode === "24h") query.set("endAt", new Date(`${endDate}T12:00:00+01:00`).toISOString());
      const response = await fetch(`/api/availability?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRooms(result.rooms as AvailableRoom[]); setSearched(true);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      setMessage(reason.includes("24 hours ahead") ? english ? "Choose a check-in at least 24 hours ahead." : "Escolha uma entrada com pelo menos 24 horas de antecedência." : labels.error);
    } finally { setSearching(false); }
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    const guestName = String(form.get("guestName") ?? "").trim();
    const guestPhone = String(form.get("guestPhone") ?? "").trim();
    const guestEmail = String(form.get("guestEmail") ?? "").trim();
    if (!guestName || !guestPhone || !guestEmail) { setMessage(labels.required); return; }
    setSubmitting(true); setMessage("");
    const idempotencyKey = requestKey || crypto.randomUUID();
    setRequestKey(idempotencyKey);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestKey: idempotencyKey, roomId: selected.id, startAt: selected.stay_start, ...(mode === "24h" ? { endAt: selected.stay_end } : {}), stayMode: mode, guestCount: Number(guests), guestName, guestPhone, guestEmail, guestNotes: String(form.get("guestNotes") ?? "") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(`${labels.pending} ${labels.resultCode}: ${result.bookingCode}`);
      setSelectedId("");
    } catch (error) { setMessage(error instanceof Error ? error.message : labels.bookingError); }
    finally { setSubmitting(false); }
  }

  const card = "rounded-xs border border-sand-deep/70 bg-paper/90 shadow-2xs";
  return <div className="space-y-8">
    <form onSubmit={searchAvailability} className={`${card} grid gap-5 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-[1.1fr_1fr_1fr_.7fr_auto] lg:items-end`}>
      <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{labels.mode}<select name="stayMode" value={mode} onChange={(event) => setMode(event.target.value)} className={input}><option value="2h">{labels.modeNames["2h"]}</option><option value="noturna">{labels.modeNames.noturna}</option><option value="24h">{labels.modeNames["24h"]}</option></select></label>
      {mode !== "24h" && <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{labels.date}<input name="checkInDate" required type="date" min={luandaToday()} value={date} onChange={(event) => setDate(event.target.value)} className={input}/></label>}
      {mode !== "24h" && <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{mode === "2h" ? labels.time : labels.checkIn}<input name={mode === "2h" ? "startTime" : "checkInTime"} required type={mode === "2h" ? "time" : "text"} readOnly={mode !== "2h"} value={mode === "noturna" ? "22:00" : time} onChange={(event) => setTime(event.target.value)} className={input}/>{mode === "2h" && <span className="mt-1 block text-xs normal-case tracking-normal text-stone">{labels.timeHint}</span>}</label>}
      {mode === "24h" && <div className="sm:col-span-2 lg:col-span-4"><DateRangeCalendar locale={locale} arrival={date} departure={endDate} guests={Number(guests)} onChange={(arrival, departure) => { setDate(arrival); setEndDate(departure ?? addDays(arrival, 1)); }} title={labels.calendarTitle} fullyBooked={labels.fullyBooked} someBooked={labels.someBooked} free={labels.free} checkInLabel={labels.date} checkOutLabel={labels.checkOutDate}/><p className="mt-2 text-xs text-stone">{english ? "Check-in is at 12:00 and check-out is at 12:00 on the selected departure date." : "A entrada é às 12:00 e a saída às 12:00 na data de saída selecionada."}</p></div>}
      <label className="text-xs font-meta font-medium uppercase tracking-wider text-brown">{labels.guests}<input name="guestCount" required type="number" min={1} value={guests} onChange={(event) => setGuests(event.target.value)} className={input}/></label>
      <button type="submit" disabled={searching} className="min-h-12 rounded-xs bg-ink px-6 text-xs font-meta font-medium uppercase tracking-wider text-ivory transition hover:bg-palm disabled:opacity-60">{searching ? labels.searching : labels.search}</button>
    </form>

    {message && <p role="status" className={`${card} p-4 text-sm text-stone`}>{message}</p>}
    {searched && <section aria-live="polite" className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="font-meta text-xs uppercase tracking-wider text-gold">{modeName}</p><h2 className="mt-1 font-serif text-2xl text-brown">{rooms.length ? labels.results : labels.noResults}</h2></div><button type="button" onClick={() => { setSearched(false); setSelectedId(""); }} className="text-sm text-gold underline underline-offset-4">{labels.change}</button></div>
      {!rooms.length ? <p className={`${card} p-5 text-sm leading-relaxed text-stone`}>{labels.none}</p> : rooms.map((room) => <article key={room.id} className={`${card} grid overflow-hidden sm:grid-cols-[minmax(190px,30%)_1fr]`}>
        <div className="relative flex min-h-44 items-center justify-center border-b border-sand-deep/60 bg-sand/45 p-4 sm:border-b-0 sm:border-r">{roomPhoto(room) ? <Image src={roomPhoto(room)!} alt={roomLabel(room.name, locale)} fill unoptimized sizes="(min-width: 640px) 30vw, 100vw" className="object-cover"/> : <div className="flex min-h-36 w-full items-center justify-center border border-dashed border-sand-deep bg-paper/50 px-4 text-center font-meta text-xs uppercase tracking-wider text-stone">{labels.photo}</div>}</div>
        <div className="flex flex-col p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-serif text-2xl text-brown">{roomLabel(room.name, locale)}</h3><span className="rounded-full border border-palm/20 bg-palm-faint px-3 py-1 text-xs font-meta text-palm-soft">{labels.status}</span></div><p className="mt-2 text-sm leading-relaxed text-stone">{room.description || labels.noDescription}</p>{(room.capacity || room.amenities?.length > 0) && <ul className="mt-3 flex flex-wrap gap-2 text-xs text-stone">{room.capacity && <li className="rounded-full border border-sand-deep px-3 py-1">{labels.capacity} {room.capacity} {labels.guestsWord}</li>}{room.amenities?.map((amenity) => <li key={amenity} className="rounded-full border border-sand-deep px-3 py-1">{amenity}</li>)}</ul>}<div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-sand-deep/60 pt-4"><div><span className="block font-meta text-xs uppercase tracking-wider text-stone">{labels.price}</span><span className="font-serif text-2xl text-gold">{formatKz(room.price_kz, locale)}</span>{mode === "24h" && <span className="mt-1 block text-xs text-palm-soft">{labels.included}</span>}</div><button type="button" onClick={() => { setSelectedId(room.id); document.getElementById("booking-details")?.scrollIntoView({ behavior: "smooth", block: "center" }); }} className="min-h-11 rounded-xs bg-ink px-5 text-xs font-meta uppercase tracking-wider text-ivory hover:bg-palm">{labels.choose}</button></div></div>
      </article>)}</section>}

    {selected && <form id="booking-details" onSubmit={submitBooking} onChange={() => setRequestKey("")} className={`${card} space-y-5 p-5 sm:p-7`}><div><p className="font-meta text-xs uppercase tracking-wider text-gold">{labels.selected}</p><h2 className="mt-1 font-serif text-2xl text-brown">{roomLabel(selected.name, locale)}</h2><p className="mt-1 text-sm text-stone">{modeName} · {new Intl.DateTimeFormat(english ? "en-GB" : "pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Luanda" }).format(new Date(selected.stay_start))} — {new Intl.DateTimeFormat(english ? "en-GB" : "pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Luanda" }).format(new Date(selected.stay_end))}</p><p className="mt-2 font-serif text-xl text-gold">{formatKz(selected.price_kz, locale)}</p></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-meta uppercase tracking-wider text-brown">{labels.name}<input name="guestName" required maxLength={160} autoComplete="name" className={input}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{labels.phone}<input name="guestPhone" required maxLength={60} type="tel" autoComplete="tel" className={input}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{labels.email}<input name="guestEmail" required maxLength={200} type="email" autoComplete="email" className={input}/></label><label className="text-xs font-meta uppercase tracking-wider text-brown">{labels.notes}<textarea name="guestNotes" maxLength={2000} rows={2} className={input}/></label></div><p className="text-xs text-stone">{labels.notice}</p><button disabled={submitting} className="min-h-12 rounded-xs bg-ink px-6 text-xs font-meta uppercase tracking-wider text-ivory hover:bg-palm disabled:opacity-60">{submitting ? labels.sending : labels.submit}</button></form>}
  </div>;
}

function luandaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function DateRangeCalendar({ locale, arrival, departure, guests, onChange, title, fullyBooked, someBooked, free, checkInLabel, checkOutLabel, range = true }: {
  locale: Locale; arrival: string; departure: string; guests: number;
  onChange: (arrival: string, departure?: string) => void;
  title: string; fullyBooked: string; someBooked: string; free: string; checkInLabel: string; checkOutLabel: string;
  range?: boolean;
}) {
  const english = locale === "en";
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(`${arrival.slice(0, 7)}-01T12:00:00Z`));
  const [availability, setAvailability] = useState<Record<string, { total: number; available: number }>>({});
  const [loading, setLoading] = useState(false);
  const [selectionStep, setSelectionStep] = useState<"arrival" | "departure">("arrival");
  useEffect(() => { setVisibleMonth(new Date(`${arrival.slice(0, 7)}-01T12:00:00Z`)); }, [arrival]);
  useEffect(() => { if (!range) setSelectionStep("arrival"); }, [range]);
  useEffect(() => {
    const first = new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth(), 1));
    const through = new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth() + 2, 0));
    const from = dateKey(first); const to = dateKey(through);
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/calendar?from=${from}&to=${to}&guests=${Math.max(1, guests || 1)}`, { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error("calendar"); return response.json(); })
      .then(result => setAvailability(Object.fromEntries((result.days as { stay_date: string; total_rooms: number; available_rooms: number }[]).map(day => [day.stay_date, { total: day.total_rooms, available: day.available_rooms }])) as Record<string, { total: number; available: number }>))
      .catch(error => { if (error.name !== "AbortError") setAvailability({}); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [visibleMonth, guests]);
  const months = [0, 1].map(offset => new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth() + offset, 1)));
  const today = luandaToday();
  const minCheckIn = minimumCheckInDate(today);
  const monthFormat = new Intl.DateTimeFormat(english ? "en-GB" : "pt-PT", { month: "long", year: "numeric", timeZone: "UTC" });
  const weekdays = english ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  function moveMonth(offset: number) { setVisibleMonth(new Date(Date.UTC(visibleMonth.getUTCFullYear(), visibleMonth.getUTCMonth() + offset, 1))); }
  return <div className="rounded-xs border border-sand-deep/80 bg-paper p-4 sm:p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="font-serif text-lg text-brown">{title}</h3><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={selectionStep === "arrival"} onClick={() => setSelectionStep("arrival")} className={`rounded border px-3 py-2 text-xs ${selectionStep === "arrival" ? "border-palm bg-palm/10 text-palm" : "border-sand-deep text-stone"}`}>{checkInLabel}: {arrival}</button>{range && <button type="button" aria-pressed={selectionStep === "departure"} onClick={() => setSelectionStep("departure")} className={`rounded border px-3 py-2 text-xs ${selectionStep === "departure" ? "border-palm bg-palm/10 text-palm" : "border-sand-deep text-stone"}`}>{checkOutLabel}: {departure}</button>}</div></div>
    <div className="mb-3 flex items-center justify-between"><button type="button" onClick={() => moveMonth(-1)} disabled={dateKey(months[0]) <= today.slice(0, 7) + "-01"} aria-label={english ? "Previous month" : "Mês anterior"} className="rounded px-3 py-2 text-lg text-brown hover:bg-sand disabled:opacity-30">‹</button><span className="text-xs text-stone">{loading ? (english ? "Loading availability…" : "A carregar disponibilidade…") : " "}</span><button type="button" onClick={() => moveMonth(1)} aria-label={english ? "Next month" : "Mês seguinte"} className="rounded px-3 py-2 text-lg text-brown hover:bg-sand">›</button></div>
    <div className="grid gap-6 md:grid-cols-2">{months.map(month => {
      const firstDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
      const offset = (firstDay.getUTCDay() + 6) % 7;
      const daysInMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
      return <div key={dateKey(firstDay)}><h4 className="mb-3 text-center font-meta text-sm font-medium capitalize text-brown">{monthFormat.format(month)}</h4><div className="grid grid-cols-7 gap-1">{weekdays.map(day => <span key={day} className="py-1 text-center text-[10px] font-meta uppercase text-stone">{day}</span>)}{Array.from({ length: offset }, (_, i) => <span key={`pad-${i}`} />)}{Array.from({ length: daysInMonth }, (_, i) => {
        const day = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), i + 1));
        const key = dateKey(day); const status = availability[key];
        const fullyUnavailable = !!status && status.total > 0 && status.available === 0;
        const partly = !!status && status.available > 0 && status.available < status.total;
        const selected = key === arrival || (range && key === departure);
        const inRange = key > arrival && key < departure;
        const past = key < minCheckIn;
        const selectingValidDeparture = range && selectionStep === "departure" && key > arrival;
        return <button key={key} type="button" disabled={past || (fullyUnavailable && !selectingValidDeparture)} title={fullyUnavailable ? fullyBooked : partly ? someBooked : free} onClick={() => {
          if (!range) {
            onChange(key);
            setSelectionStep("arrival");
          } else if (selectionStep === "arrival") {
            onChange(key, undefined);
            setSelectionStep("departure");
          } else if (key > arrival) {
            onChange(arrival, key);
            setSelectionStep("arrival");
          } else {
            onChange(key, undefined);
            setSelectionStep("departure");
          }
        }} className={`relative aspect-square rounded text-sm transition disabled:cursor-not-allowed disabled:opacity-35 ${selected ? "bg-palm text-white" : fullyUnavailable ? "bg-terracotta/20 text-terracotta line-through" : partly ? "bg-gold/20 text-brown" : inRange ? "bg-palm/10 text-brown" : "text-ink hover:bg-sand"}`}>{i + 1}{partly && !selected && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold"/>}</button>;
      })}</div></div>;
    })}</div>
    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-sand-deep pt-3 text-[11px] text-stone"><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-palm"/>{english ? "Selected dates" : "Datas selecionadas"}</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-terracotta/25"/>{fullyBooked}</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-gold/25"/>{someBooked}</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-sand"/>{free}</span></div>
    <p className="mt-2 text-[11px] leading-relaxed text-stone">{range ? (english ? "Calendar colors show availability for a one-day stay. The search checks the full selected period, including each intervening day." : "As cores mostram a disponibilidade para uma estadia de um dia. A pesquisa valida todo o intervalo selecionado, incluindo os dias intermédios.") : (english ? "Calendar colors show room availability for a one-day stay. Choose an available arrival date." : "As cores mostram a disponibilidade dos quartos para uma estadia de um dia. Escolha uma data de entrada disponível.")}</p>
  </div>;
}

function dateKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function minimumCheckInDate(today: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Luanda", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  return addDays(today, hour < 12 ? 1 : 2);
}
