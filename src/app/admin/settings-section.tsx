"use client";

import { useEffect, useState, type FormEvent } from "react";

type SiteSettings = {
  address: string;
  plusCode: string;
  latitude: string;
  longitude: string;
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  email: string;
  social: { instagram: string; tiktok: string; facebook: string };
  updatedAt: string;
};

type StayMode = { slug: string; name: string; priceKz: number; isActive: boolean; updatedAt: string };
type ModeDraft = { priceKz: string; isActive: boolean };
type Integrations = { telegramConfigured: boolean; emailConfigured: boolean };

const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold";
const emptySettings: SiteSettings = {
  address: "", plusCode: "", latitude: "", longitude: "", phone: "", phoneDisplay: "", whatsapp: "", email: "",
  social: { instagram: "", tiktok: "", facebook: "" }, updatedAt: "",
};

export default function SettingsSection({ canWrite }: { canWrite: boolean }) {
  const [settings, setSettings] = useState<SiteSettings>(emptySettings);
  const [modes, setModes] = useState<StayMode[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ModeDraft>>({});
  const [integrations, setIntegrations] = useState<Integrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [savingSite, setSavingSite] = useState(false);
  const [savingMode, setSavingMode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/settings", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar as configurações.");
      if (!active) return;
      setSettings({ ...data.settings, latitude: String(data.settings.latitude), longitude: String(data.settings.longitude) });
      setModes(data.stayModes);
      setDrafts(Object.fromEntries(data.stayModes.map((mode: StayMode) => [mode.slug, { priceKz: String(mode.priceKz), isActive: mode.isActive }])));
      setIntegrations(data.integrations);
      setSettingsLoaded(true);
    }).catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "Não foi possível carregar as configurações.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function saveSite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingSite(true); setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "site", settings }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar os dados do resort.");
      setSettings(data.settings);
      setMessage("Contactos e localização guardados. O site público já usa estes dados.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível guardar os dados do resort.");
    } finally { setSavingSite(false); }
  }

  async function saveMode(mode: StayMode) {
    const draft = drafts[mode.slug];
    if (!draft) return;
    setSavingMode(mode.slug); setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "stayMode", slug: mode.slug, priceKz: Number(draft.priceKz), isActive: draft.isActive }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar a modalidade.");
      const saved = data.stayMode as StayMode;
      setModes((current) => current.map((item) => item.slug === saved.slug ? saved : item));
      setDrafts((current) => ({ ...current, [saved.slug]: { priceKz: String(saved.priceKz), isActive: saved.isActive } }));
      setMessage(`${saved.name} atualizado. A alteração ficou registada no histórico de atividades.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível guardar a modalidade.");
    } finally { setSavingMode(""); }
  }

  function updateSocial(network: keyof SiteSettings["social"], value: string) {
    setSettings((current) => ({ ...current, social: { ...current.social, [network]: value } }));
  }

  return <section className="space-y-6">
    <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Administração do resort</p><h2 className="mt-1 font-serif text-2xl text-brown">Configurações</h2><p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone">Edite os contactos públicos e o tarifário usado na pesquisa de disponibilidade. As alterações ficam associadas à conta administradora no histórico.</p></div>

    {message && <p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}
    {loading && <p className="border border-sand-deep bg-paper p-5 text-sm text-stone">A carregar configurações…</p>}

    {!loading && settingsLoaded && <>
      <form onSubmit={saveSite} className="border border-sand-deep/80 bg-paper">
        <div className="border-b border-sand-deep/70 px-4 py-4 sm:px-5"><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Informação pública</p><h3 className="mt-1 font-serif text-xl text-brown">Localização e contactos</h3><p className="mt-1 text-xs text-stone">Estes dados aparecem no rodapé, na página de contactos e nos botões de contacto do site.</p></div>
        <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <label className="text-xs text-stone sm:col-span-2">Morada<input name="address" required minLength={4} maxLength={240} value={settings.address} onChange={(event) => setSettings({ ...settings, address: event.target.value })} className={field}/></label>
          <label className="text-xs text-stone">Plus Code<input name="plusCode" required maxLength={32} value={settings.plusCode} onChange={(event) => setSettings({ ...settings, plusCode: event.target.value })} className={field}/></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs text-stone">Latitude<input name="latitude" required type="number" step="any" min={-90} max={90} value={settings.latitude} onChange={(event) => setSettings({ ...settings, latitude: event.target.value })} className={field}/></label><label className="text-xs text-stone">Longitude<input name="longitude" required type="number" step="any" min={-180} max={180} value={settings.longitude} onChange={(event) => setSettings({ ...settings, longitude: event.target.value })} className={field}/></label></div>
          <label className="text-xs text-stone">Telefone para ligação<input name="phone" required type="tel" maxLength={32} value={settings.phone} onChange={(event) => setSettings({ ...settings, phone: event.target.value })} className={field}/></label>
          <label className="text-xs text-stone">Telefone apresentado<input name="phoneDisplay" required type="tel" maxLength={40} value={settings.phoneDisplay} onChange={(event) => setSettings({ ...settings, phoneDisplay: event.target.value })} className={field}/></label>
          <label className="text-xs text-stone">WhatsApp — indicativo e números<input name="whatsapp" required inputMode="numeric" maxLength={20} value={settings.whatsapp} onChange={(event) => setSettings({ ...settings, whatsapp: event.target.value.replace(/\D/g, "") })} className={field}/></label>
          <label className="text-xs text-stone">Email público<input name="email" required type="email" maxLength={254} value={settings.email} onChange={(event) => setSettings({ ...settings, email: event.target.value })} className={field}/></label>
          <label className="text-xs text-stone">Instagram<input name="instagram" type="url" placeholder="https://www.instagram.com/..." value={settings.social.instagram} onChange={(event) => updateSocial("instagram", event.target.value)} className={field}/></label>
          <label className="text-xs text-stone">TikTok<input name="tiktok" type="url" placeholder="https://www.tiktok.com/@..." value={settings.social.tiktok} onChange={(event) => updateSocial("tiktok", event.target.value)} className={field}/></label>
          <label className="text-xs text-stone sm:col-span-2">Facebook<input name="facebook" type="url" placeholder="https://www.facebook.com/..." value={settings.social.facebook} onChange={(event) => updateSocial("facebook", event.target.value)} className={field}/></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-deep/70 px-4 py-3 sm:px-5"><p className="text-[10px] text-stone">O mapa usa as coordenadas indicadas acima. Guarde apenas coordenadas confirmadas.</p><button disabled={!canWrite || savingSite} className="min-h-10 rounded bg-palm px-4 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{savingSite ? "A guardar…" : "Guardar informação pública"}</button></div>
      </form>

      <section className="border border-sand-deep/80 bg-paper">
        <div className="border-b border-sand-deep/70 px-4 py-4 sm:px-5"><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Modalidades de estadia</p><h3 className="mt-1 font-serif text-xl text-brown">Tarifário e disponibilidade</h3><p className="mt-1 text-xs text-stone">O preço é usado pela página de reservas e pela verificação de disponibilidade. Desativar uma modalidade impede novos pedidos para essa opção.</p></div>
        <div className="divide-y divide-sand-deep/60 px-4 sm:px-5">
          {modes.map((mode) => {
            const draft = drafts[mode.slug] ?? { priceKz: String(mode.priceKz), isActive: mode.isActive };
            return <div key={mode.slug} className="grid gap-3 py-4 sm:grid-cols-[minmax(12rem,1fr)_10rem_auto_auto] sm:items-end">
              <div><p className="text-sm font-medium text-brown">{mode.name}</p><p className="mt-1 text-[10px] text-stone">{mode.slug === "2h" ? "Início escolhido pelo cliente · 2 horas" : mode.slug === "noturna" ? "Entrada 22:00 · saída 08:00" : "Entrada 12:00 · saída às 12:00 do dia de saída"}</p></div>
              <label className="text-xs text-stone">Preço (Kz)<input name={`price-${mode.slug}`} required type="number" min={1} max={1000000000} step={1} value={draft.priceKz} onChange={(event) => setDrafts((current) => ({ ...current, [mode.slug]: { ...draft, priceKz: event.target.value } }))} className={field}/></label>
              <label className="flex min-h-10 items-center gap-2 text-xs text-stone"><input name={`active-${mode.slug}`} type="checkbox" checked={draft.isActive} onChange={(event) => setDrafts((current) => ({ ...current, [mode.slug]: { ...draft, isActive: event.target.checked } }))}/> Ativa</label>
              <button type="button" disabled={!canWrite || savingMode === mode.slug} onClick={() => void saveMode(mode)} className="min-h-10 rounded border border-palm/30 px-4 text-xs text-palm hover:bg-palm-faint disabled:opacity-50">{savingMode === mode.slug ? "A guardar…" : "Guardar"}</button>
            </div>;
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border border-sand-deep/80 bg-paper p-4 sm:p-5"><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Integrações</p><h3 className="mt-1 font-serif text-xl text-brown">Notificações</h3><div className="mt-4 divide-y divide-sand-deep/60 border-y border-sand-deep/60 text-xs"><div className="flex items-center justify-between gap-3 py-3"><span>Telegram da equipa</span><span className={`rounded-full px-2.5 py-1 ${integrations?.telegramConfigured ? "bg-palm-faint text-palm" : "bg-sand/60 text-stone"}`}>{integrations?.telegramConfigured ? "Variáveis presentes" : "Por configurar"}</span></div><div className="flex items-center justify-between gap-3 py-3"><span>Email para clientes</span><span className={`rounded-full px-2.5 py-1 ${integrations?.emailConfigured ? "bg-palm-faint text-palm" : "bg-sand/60 text-stone"}`}>{integrations?.emailConfigured ? "SMTP configurado" : "Por configurar"}</span></div></div><p className="mt-3 text-[10px] leading-relaxed text-stone">Tokens e palavras-passe não são apresentados nem alterados aqui. Configure-os nas variáveis de ambiente do projeto Vercel.</p></section>
        <section className="border border-sand-deep/80 bg-paper p-4 sm:p-5"><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Segurança</p><h3 className="mt-1 font-serif text-xl text-brown">Alterações auditadas</h3><p className="mt-3 text-sm leading-relaxed text-stone">Cada atualização de contactos e tarifário fica associada à conta administradora no Histórico de atividades. Os dados privados do painel e as chaves de integração continuam apenas no servidor.</p><p className="mt-3 text-xs text-stone">As horas de entrada e saída são regras operacionais do sistema; esta secção permite gerir preços e ativar modalidades.</p></section>
      </div>
    </>}
  </section>;
}
