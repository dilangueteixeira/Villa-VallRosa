"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type NewsletterCampaign = {
  id: string;
  subject: string;
  status: "queued" | "sending" | "sent" | "failed";
  recipient_total: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
};

const buttonClass = "min-h-11 rounded bg-palm px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-palm-soft disabled:cursor-wait disabled:opacity-60";

export default function NewsletterSection() {
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [deliveryConfigured, setDeliveryConfigured] = useState(false);
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignBody, setCampaignBody] = useState("");
  const [campaignRequestKey, setCampaignRequestKey] = useState("");
  const [campaignBusy, setCampaignBusy] = useState(false);
  const [campaignMessage, setCampaignMessage] = useState("");
  const [runningCampaignId, setRunningCampaignId] = useState("");

  const loadCampaigns = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/newsletter/campaigns", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
      setSubscriberCount(Number(data.subscribedCount) || 0);
      setDeliveryConfigured(data.deliveryConfigured === true);
    } catch {
      setCampaignMessage("Não foi possível carregar as campanhas agora.");
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  async function sendCampaignBatch(id: string) {
    setRunningCampaignId(id);
    setCampaignMessage("A enviar emails individuais aos subscritores ativos…");
    try {
      for (let batch = 0; batch < 100; batch += 1) {
        const response = await fetch(`/api/admin/newsletter/campaigns/${encodeURIComponent(id)}/dispatch`, { method: "POST" });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "O envio foi interrompido.");
        const updated = data?.campaign as NewsletterCampaign | undefined;
        if (updated?.id) setCampaigns((previous) => previous.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
        if (data?.processed === 0 || updated?.status === "sent" || updated?.status === "failed") break;
      }
      setCampaignMessage("Lote processado. Consulte o estado e retome o envio se ainda houver destinatários pendentes.");
      await loadCampaigns();
    } catch (error) {
      setCampaignMessage(error instanceof Error ? error.message : "Não foi possível continuar o envio.");
      await loadCampaigns();
    } finally {
      setRunningCampaignId("");
    }
  }

  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCampaignBusy(true);
    setCampaignMessage("");
    try {
      const requestKey = campaignRequestKey || crypto.randomUUID();
      setCampaignRequestKey(requestKey);
      const response = await fetch("/api/admin/newsletter/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestKey, subject: campaignSubject, bodyText: campaignBody }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Não foi possível preparar a campanha.");
      setCampaignSubject("");
      setCampaignBody("");
      setCampaignRequestKey("");
      setCampaignMessage(`Campanha preparada para ${Number(data.recipientTotal) || 0} subscritor(es). O envio começou.`);
      await loadCampaigns();
      await sendCampaignBatch(String(data.campaignId));
    } catch (error) {
      setCampaignMessage(error instanceof Error ? error.message : "Não foi possível preparar a campanha.");
    } finally {
      setCampaignBusy(false);
    }
  }

  const busy = campaignBusy || runningCampaignId !== "";

  return <section className="space-y-6">
    <header>
      <p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Comunicação com consentimento</p>
      <h2 className="mt-1 font-serif text-2xl text-brown">Newsletter e campanhas</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone">Envie novidades, eventos e promoções às pessoas que aceitaram receber emails. Cada destinatário recebe uma mensagem individual com uma ligação para cancelar a subscrição.</p>
    </header>

    <div className="border border-sand-deep/80 bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-brown">Subscritores ativos</p>
          <p className="mt-1 font-serif text-3xl text-palm">{subscriberCount}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs ${deliveryConfigured ? "bg-palm-faint text-palm" : "bg-sand/60 text-stone"}`}>
          {deliveryConfigured ? "Email configurado" : "SMTP ou APP_BASE_URL em falta"}
        </span>
      </div>

      <form onSubmit={(event) => void createCampaign(event)} className="mt-5 grid gap-3">
        <label htmlFor="newsletter-campaign-subject" className="text-xs font-medium text-brown">Assunto<input id="newsletter-campaign-subject" name="subject" required maxLength={160} value={campaignSubject} onChange={(event) => { setCampaignSubject(event.target.value); setCampaignRequestKey(""); }} className="mt-1 min-h-11 w-full rounded border border-sand-deep bg-paper px-3 text-sm" /></label>
        <label htmlFor="newsletter-campaign-body" className="text-xs font-medium text-brown">Mensagem<textarea id="newsletter-campaign-body" name="bodyText" required maxLength={10000} rows={8} value={campaignBody} onChange={(event) => { setCampaignBody(event.target.value); setCampaignRequestKey(""); }} className="mt-1 w-full rounded border border-sand-deep bg-paper px-3 py-2 text-sm leading-relaxed" /></label>
        <p className="text-xs leading-relaxed text-stone">Ao enviar, a campanha será enviada a todos os subscritores ativos. Revise cuidadosamente o texto antes de continuar. Não inclua dados de reservas ou pagamentos.</p>
        <button type="submit" disabled={!deliveryConfigured || subscriberCount === 0 || busy} className={`${buttonClass} w-fit`}>
          {busy ? "A preparar envio…" : `Preparar e enviar para ${subscriberCount} subscritor(es)`}
        </button>
        {campaignMessage && <p role="status" className="text-sm text-stone">{campaignMessage}</p>}
      </form>
    </div>

    <div className="border border-sand-deep/80 bg-paper p-5 sm:p-6">
      <h3 className="font-serif text-xl text-brown">Campanhas recentes</h3>
      <div className="mt-2 divide-y divide-sand-deep/50">
        {campaigns.map((campaign) => <div key={campaign.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
          <div className="min-w-0"><p className="truncate font-medium text-brown">{campaign.subject}</p><p className="mt-1 text-xs text-stone">{new Date(campaign.created_at).toLocaleString("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "short", timeStyle: "short" })} · {campaign.sent_count}/{campaign.recipient_total} enviados · {campaign.failed_count} falhas finais · {campaign.status === "queued" ? "Na fila" : campaign.status === "sending" ? "A enviar" : campaign.status === "sent" ? "Enviada" : "Falhou"}</p></div>
          {(campaign.status === "queued" || campaign.status === "sending") && <button type="button" disabled={busy} onClick={() => void sendCampaignBatch(campaign.id)} className="min-h-10 rounded border border-sand-deep px-3 text-xs font-medium text-brown hover:bg-sand/40 disabled:opacity-50">{runningCampaignId === campaign.id ? "A enviar…" : "Retomar envio"}</button>}
        </div>)}
        {!campaigns.length && <p className="py-4 text-xs text-stone">Ainda não foram criadas campanhas.</p>}
      </div>
    </div>
  </section>;
}
