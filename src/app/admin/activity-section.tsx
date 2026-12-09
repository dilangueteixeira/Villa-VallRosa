"use client";

import { useCallback, useEffect, useState } from "react";

type TeamMember = { id: string; email: string; role: "admin" | "staff"; active: boolean };
type ActivityEvent = {
  id: string;
  eventType: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  entityType: string;
  entityId: string | null;
  occurredAt: string;
  reference: string | null;
  details: Record<string, unknown>;
};

const eventLabels: Record<string, string> = {
  request_created: "Pedido de reserva criado",
  status_changed: "Estado da reserva alterado",
  booking_rescheduled: "Reserva reprogramada",
  manual_booking_created: "Reserva manual criada",
  team_member_invited: "Pessoa convidada para a equipa",
  team_member_role_changed: "Função da equipa alterada",
  team_member_deactivated: "Acesso da equipa desativado",
  team_member_activated: "Acesso da equipa reativado",
  room_updated: "Quarto atualizado",
  room_block_created: "Bloqueio de quarto criado",
  customer_updated: "Ficha de cliente atualizada",
  contact_logged: "Contacto ou nota registada",
  payment_recorded: "Pagamento registado",
  payment_verified: "Pagamento verificado",
  payment_voided: "Pagamento anulado",
  payment_method_created: "Método de pagamento criado",
  payment_method_updated: "Método de pagamento atualizado",
  resort_settings_updated: "Configurações públicas do resort atualizadas",
  stay_mode_updated: "Tarifa de modalidade atualizada",
  menu_catalog_updated: "Cardápio atualizado",
};

export default function ActivitySection() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadPage = useCallback(async (nextPage: number) => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/audit?page=${nextPage}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar o histórico.");
      setEvents(current=>nextPage===1?data.events:[...current,...data.events]);
      setPage(nextPage); setHasMore(data.hasMore === true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível carregar o histórico."); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([fetch("/api/admin/team", { cache: "no-store" }), fetch("/api/admin/audit?page=1", { cache: "no-store" })]).then(async ([teamResponse, auditResponse]) => {
      const [teamData, auditData] = await Promise.all([teamResponse.json(), auditResponse.json()]);
      if (!teamResponse.ok) throw new Error(teamData.error ?? "Não foi possível carregar a equipa.");
      if (!auditResponse.ok) throw new Error(auditData.error ?? "Não foi possível carregar o histórico.");
      if (active) {
        setMembers(teamData.members);
        setEvents(auditData.events);
        setPage(1);
        setHasMore(auditData.hasMore === true);
      }
    }).catch(error=>{if(active)setMessage(error instanceof Error?error.message:"Não foi possível carregar o histórico.");});
    return () => { active = false; };
  }, []);

  const filtered = events.filter(event=>{
    const actor = event.actorEmail ?? members.find(member=>member.id===event.actorId)?.email ?? event.actorId ?? "Sistema";
    const searchable = `${eventLabels[event.eventType]??event.eventType} ${actor} ${event.entityType} ${event.reference??""} ${event.entityId??""} ${JSON.stringify(event.details)}`.toLocaleLowerCase("pt-PT");
    return searchable.includes(search.trim().toLocaleLowerCase("pt-PT"));
  });

  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Rastreabilidade</p><h2 className="mt-1 font-serif text-2xl text-brown">Histórico de atividades</h2><p className="mt-1 text-xs text-stone">Ações administrativas e eventos de reserva, por ordem cronológica.</p></div><label className="w-full max-w-sm text-xs text-stone">Pesquisar no histórico<input name="activitySearch" type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Pessoa, ação ou código" className="mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink"/></label></div>
    {message&&<p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}
    <div className="divide-y divide-sand-deep/60 border-y border-sand-deep/70 bg-paper">
      {filtered.map(event=>{
        const actor = event.actorEmail ?? members.find(member=>member.id===event.actorId)?.email ?? (event.actorId?`Utilizador ${event.actorId.slice(0,8)}`:"Sistema");
        const subject = event.reference?`Reserva ${event.reference}`:event.entityType==="team_member"?String(event.details.email??"Conta da equipa"):event.entityType==="room"?"Quarto":event.entityType==="room_block"?"Bloqueio de quarto":event.entityType==="customer"?"Cliente":event.entityType==="resort_settings"?"Informação pública do resort":event.entityType==="stay_mode"?`Modalidade: ${event.entityId??""}`:event.entityType==="menu_catalog"?"Cardápio público":(event.entityType==="payment"||event.entityType==="contact")&&typeof event.details.bookingCode==="string"?`Reserva ${event.details.bookingCode}`:event.entityType==="payment_method"?`Método: ${String(event.details.name??"pagamento")}`:event.entityType==="contact"?"Contacto de cliente":event.entityType;
        const status = typeof event.details.status === "string" ? event.details.status : "";
        const reason = typeof event.details.reason === "string" ? event.details.reason : "";
        const changedFields = Array.isArray(event.details.changedFields) ? event.details.changedFields.filter((value): value is string => typeof value === "string").map(fieldLabel) : [];
        const paymentDetails = event.entityType === "payment" ? [typeof event.details.amountKz === "number" ? `${new Intl.NumberFormat("pt-PT").format(event.details.amountKz)} Kz` : "", typeof event.details.method === "string" ? event.details.method : ""].filter(Boolean).join(" · ") : "";
        const stayModeDetails = event.entityType === "stay_mode" ? [typeof event.details.price_kz === "number" ? `${new Intl.NumberFormat("pt-PT").format(event.details.price_kz)} Kz` : "", typeof event.details.is_active === "boolean" ? event.details.is_active ? "Ativa" : "Inativa" : ""].filter(Boolean).join(" · ") : "";
        const menuDetails = event.entityType === "menu_catalog" ? [typeof event.details.categories === "number" ? `${event.details.categories} categorias` : "", typeof event.details.items === "number" ? `${event.details.items} itens` : ""].filter(Boolean).join(" · ") : "";
        const contactDetails = event.entityType === "contact" ? [typeof event.details.channel === "string" ? event.details.channel : "", typeof event.details.direction === "string" ? event.details.direction : ""].filter(Boolean).join(" · ") : "";
        return <article key={event.id} className="grid gap-2 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_190px] sm:items-start">
          <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium text-brown">{eventLabels[event.eventType]??event.eventType.replaceAll("_"," ")}</h3>{status&&<span className="rounded-full bg-sand/70 px-2 py-0.5 text-[10px] text-stone">{statusLabel(status)}</span>}</div><p className="mt-1 text-xs text-stone">{subject}{event.entityId&&!event.reference&&event.entityType!=="stay_mode"&&event.entityType!=="menu_catalog"?` · ${event.entityId.slice(0,8)}`:""}</p>{paymentDetails&&<p className="mt-2 text-xs text-stone">{paymentDetails}</p>}{stayModeDetails&&<p className="mt-2 text-xs text-stone">{stayModeDetails}</p>}{menuDetails&&<p className="mt-2 text-xs text-stone">{menuDetails}</p>}{contactDetails&&<p className="mt-2 text-xs text-stone">{contactDetails}</p>}{changedFields.length>0&&<p className="mt-2 text-xs text-stone">Campos alterados: {changedFields.join(", ")}</p>}{reason&&<p className="mt-2 border-l border-terracotta/50 pl-2 text-xs text-stone">Motivo: {reason}</p>}</div>
          <div className="text-[11px] text-stone sm:text-right"><p className="font-medium text-ink">{actor}</p><p className="mt-1">{formatInstant(event.occurredAt)}</p>{event.actorRole&&<p className="mt-1">{event.actorRole==="admin"?"Administrador":"Operações"}</p>}</div>
        </article>;
      })}
      {!filtered.length&&!busy&&<p className="px-4 py-12 text-center text-sm text-stone">{events.length?"Nenhum evento corresponde à pesquisa.":"Ainda não há eventos registados."}</p>}
      {busy&&!events.length&&<p className="px-4 py-12 text-center text-sm text-stone">A carregar o histórico…</p>}
    </div>
    {hasMore&&<div className="text-center"><button type="button" disabled={busy} onClick={()=>void loadPage(page+1)} className="rounded border border-sand-deep bg-paper px-4 py-2.5 text-xs text-brown disabled:opacity-50">{busy?"A carregar…":"Carregar atividades anteriores"}</button></div>}
  </section>;
}

function fieldLabel(value: string) {
  return ({
    full_name: "nome", email: "email", phone: "telefone", address: "morada", plus_code: "Plus Code",
    latitude: "latitude", longitude: "longitude", phone_display: "telefone apresentado", whatsapp: "WhatsApp",
    social_links: "redes sociais",
  } as Record<string, string>)[value] ?? value.replaceAll("_", " ");
}

function statusLabel(status: string) {
  return ({pending:"Pendente",confirmed:"Confirmada",rejected:"Rejeitada",cancelled:"Cancelada",expired:"Expirada",recorded:"Registado",verified:"Verificado",voided:"Anulado"} as Record<string,string>)[status]??status;
}

function formatInstant(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())?"—":new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Luanda"}).format(date);
}
