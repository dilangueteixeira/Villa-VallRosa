"use client";

import { useEffect, useState } from "react";
import { currentLuandaIsoWeek, getWeeklyPeriod } from "@/lib/weekly-export";

type ExportKind = "reservations" | "payments" | "contacts" | "activities";

const buttonClass = "min-h-11 rounded bg-palm px-4 py-2.5 text-left text-sm font-medium text-white transition-colors hover:bg-palm-soft disabled:cursor-wait disabled:opacity-60";

export default function ExportsSection() {
  const [week, setWeek] = useState("");
  const [busy, setBusy] = useState<ExportKind | "">("");
  const [message, setMessage] = useState("");
  const period = getWeeklyPeriod(week);

  useEffect(() => {
    setWeek(currentLuandaIsoWeek());
  }, []);

  async function download(kind: ExportKind) {
    setBusy(kind);
    setMessage("");
    try {
      const params = new URLSearchParams({ week, format: "csv", type: kind });
      const response = await fetch(`/api/admin/exports?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(typeof data?.error === "string" ? data.error : "Não foi possível descarregar o ficheiro.");
      }

      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      const fileLabel = kind === "reservations" ? "reservas" : kind === "payments" ? "pagamentos" : kind === "contacts" ? "contactos" : "atividades";
      link.download = `villa-valrosa-${fileLabel}-${week}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível descarregar o ficheiro.");
    } finally {
      setBusy("");
    }
  }

  return <section className="space-y-6">
    <header>
      <p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Arquivo operacional</p>
      <h2 className="mt-1 font-serif text-2xl text-brown">Exportações semanais</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone">Descarregue reservas, pagamentos, contactos e atividades de uma semana. As datas e horas dos ficheiros usam o fuso de Luanda.</p>
    </header>

    <div className="grid gap-5 xl:grid-cols-[minmax(260px,.7fr)_minmax(0,1.3fr)]">
      <div className="h-fit border border-sand-deep/80 bg-paper p-5">
        <label htmlFor="weekly-export-week" className="block text-xs font-medium text-brown">Semana a exportar</label>
        <input id="weekly-export-week" name="week" type="week" value={week} onChange={(event) => { setWeek(event.target.value); setMessage(""); }} className="mt-2 min-h-11 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink" />
        {period && <p className="mt-2 text-xs text-stone">De {period.startDate} a {period.lastDate} · segunda a domingo</p>}
        {!period && <p role="alert" className="mt-2 text-xs text-terracotta">Escolha uma semana válida.</p>}
        {message && <p role="alert" className="mt-4 border-l-2 border-terracotta pl-3 text-sm text-terracotta">{message}</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article className="flex flex-col items-start border border-sand-deep/80 bg-paper p-5">
          <p className="font-meta text-[10px] uppercase tracking-[.14em] text-gold">Ficheiro CSV</p>
          <h3 className="mt-2 font-serif text-xl text-brown">Conversas e contactos</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-stone">Inclui data, cliente ou reserva, canal, assunto, nota operacional e autoria.</p>
          <button type="button" disabled={!period || busy !== ""} onClick={() => void download("contacts")} className={`${buttonClass} mt-5 w-full`}>
            {busy === "contacts" ? "A preparar…" : "Descarregar contactos CSV"}
          </button>
        </article>

        <article className="flex flex-col items-start border border-sand-deep/80 bg-paper p-5">
          <p className="font-meta text-[10px] uppercase tracking-[.14em] text-gold">Ficheiro CSV</p>
          <h3 className="mt-2 font-serif text-xl text-brown">Pagamentos registados</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-stone">Inclui reserva, método, valor, estado, referência e quem registou ou verificou.</p>
          <button type="button" disabled={!period || busy !== ""} onClick={() => void download("payments")} className={`${buttonClass} mt-5 w-full`}>
            {busy === "payments" ? "A preparar…" : "Descarregar pagamentos CSV"}
          </button>
        </article>

        <article className="flex flex-col items-start border border-sand-deep/80 bg-paper p-5">
          <p className="font-meta text-[10px] uppercase tracking-[.14em] text-gold">Ficheiro CSV</p>
          <h3 className="mt-2 font-serif text-xl text-brown">Reservas criadas</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-stone">Inclui código, estado, quarto, modalidade, período, contacto do cliente e data de criação.</p>
          <button type="button" disabled={!period || busy !== ""} onClick={() => void download("reservations")} className={`${buttonClass} mt-5 w-full`}>
            {busy === "reservations" ? "A preparar…" : "Descarregar reservas CSV"}
          </button>
        </article>

        <article className="flex flex-col items-start border border-sand-deep/80 bg-paper p-5">
          <p className="font-meta text-[10px] uppercase tracking-[.14em] text-gold">Ficheiro CSV</p>
          <h3 className="mt-2 font-serif text-xl text-brown">Histórico de atividades</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-stone">Inclui eventos de reserva e ações administrativas registados durante a semana.</p>
          <button type="button" disabled={!period || busy !== ""} onClick={() => void download("activities")} className={`${buttonClass} mt-5 w-full`}>
            {busy === "activities" ? "A preparar…" : "Descarregar atividades CSV"}
          </button>
        </article>
      </div>
    </div>

    <div className="border-l-2 border-brass bg-paper px-4 py-3 text-xs leading-relaxed text-stone">
      <p><strong className="font-medium text-brown">Relatório para impressão:</strong> abra a versão imprimível e escolha “Guardar como PDF” na janela de impressão do navegador.</p>
      <a aria-disabled={!period} tabIndex={period ? undefined : -1} href={period ? `/admin/exportacoes/imprimir?week=${encodeURIComponent(week)}` : undefined} target="_blank" rel="noreferrer" className={`mt-3 inline-flex min-h-10 items-center rounded border border-sand-deep px-4 py-2 font-medium text-brown hover:bg-sand/40 ${!period ? "pointer-events-none opacity-50" : ""}`}>
        Abrir relatório imprimível
      </a>
      <p className="mt-4">Os dados só são obtidos por administradores. O relatório imprimível inclui reservas, pagamentos, contactos e atividades.</p>
    </div>
  </section>;
}
