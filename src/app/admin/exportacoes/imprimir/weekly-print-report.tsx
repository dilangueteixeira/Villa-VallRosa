"use client";

import { useEffect, useState } from "react";
import { formatLuandaDateTime, getWeeklyPeriod, weeklyContactChannelLabel, weeklyContactDirectionLabel, weeklyEntityLabel, weeklyEventLabel, weeklyPaymentStatusLabel, weeklyStatusLabel, type WeeklyExportData } from "@/lib/weekly-export";
import styles from "./weekly-print-report.module.css";

export default function WeeklyPrintReport({ week }: { week: string }) {
  const [report, setReport] = useState<WeeklyExportData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const period = getWeeklyPeriod(week);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void fetch(`/api/admin/exports?week=${encodeURIComponent(week)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Não foi possível carregar o relatório.");
        if (!controller.signal.aborted) setReport(data as WeeklyExportData);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Não foi possível carregar o relatório.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [week]);

  const pending = report?.reservations.filter((item) => item.status === "pending").length ?? 0;
  const confirmed = report?.reservations.filter((item) => item.status === "confirmed").length ?? 0;
  const rejected = report?.reservations.filter((item) => item.status === "rejected").length ?? 0;
  const cancelled = report?.reservations.filter((item) => item.status === "cancelled").length ?? 0;
  const expired = report?.reservations.filter((item) => item.status === "expired").length ?? 0;
  const verifiedPayments = report?.payments.filter((item) => item.status === "verified").length ?? 0;

  return <main className={styles.page}>
    <div className={styles.toolbar}>
      <a href="/admin" className={styles.backLink}>Voltar ao painel</a>
      <button type="button" onClick={() => window.print()} disabled={!report} className={styles.printButton}>Imprimir / guardar PDF</button>
    </div>

    {loading && <p role="status" className={styles.state}>A preparar o relatório…</p>}
    {!loading && error && <div role="alert" className={styles.error}><h1>Relatório não disponível</h1><p>{error}</p><a href="/admin">Voltar ao painel</a></div>}
    {!loading && report && period && <article className={styles.report}>
      <header className={styles.reportHeader}>
        <div><p className={styles.brand}>Villa ValRosa Resort · Operações</p><h1>Relatório semanal</h1><p className={styles.range}>Semana {week} · {period.startDate} a {period.lastDate} · hora de Luanda</p></div>
        <p className={styles.generated}>Gerado em {formatLuandaDateTime(new Date().toISOString())}</p>
      </header>

      <section className={styles.summary} aria-label="Resumo da semana">
        <Summary label="Pedidos criados" value={report.reservations.length} />
        <Summary label="Pendentes" value={pending} />
        <Summary label="Confirmadas" value={confirmed} />
        <Summary label="Rejeitadas" value={rejected} />
        <Summary label="Canceladas" value={cancelled} />
        <Summary label="Expiradas" value={expired} />
        <Summary label="Pagamentos" value={report.payments.length} />
        <Summary label="Verificados" value={verifiedPayments} />
        <Summary label="Contactos" value={report.contacts.length} />
        <Summary label="Atividades" value={report.activities.length} />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.kicker}>Comunicação</p><h2>Conversas e contactos registados nesta semana</h2></div><span>{report.contacts.length} registos</span></div>
        {report.contacts.length === 0 ? <p className={styles.empty}>Não foram registados contactos nesta semana.</p> : <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Data e hora</th><th scope="col">Cliente / reserva</th><th scope="col">Canal e tipo</th><th scope="col">Assunto e nota</th><th scope="col">Registado por</th></tr></thead>
          <tbody>{report.contacts.map((item) => <tr key={item.id}>
            <td>{formatLuandaDateTime(item.occurredAt)}</td>
            <td>{item.linkedRecord}</td>
            <td>{weeklyContactChannelLabel(item.channel)}<br />{weeklyContactDirectionLabel(item.direction)}</td>
            <td className={styles.details}>{item.subject && <><strong>{item.subject}</strong><br /></>}{item.note}</td>
            <td>{item.recordedByEmail}</td>
          </tr>)}</tbody>
        </table></div>}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.kicker}>Financeiro</p><h2>Pagamentos registados nesta semana</h2></div><span>{report.payments.length} registos</span></div>
        {report.payments.length === 0 ? <p className={styles.empty}>Não foram registados pagamentos nesta semana.</p> : <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Reserva / cliente</th><th scope="col">Método</th><th scope="col">Valor</th><th scope="col">Estado</th><th scope="col">Referência</th><th scope="col">Registado por</th><th scope="col">Verificado por</th><th scope="col">Registado em</th></tr></thead>
          <tbody>{report.payments.map((item) => <tr key={item.id}>
            <td><strong>{item.bookingCode}</strong><br />{item.guestName}</td>
            <td>{item.paymentMethod}</td>
            <td>{formatKz(item.amountKz)}</td>
            <td>{weeklyPaymentStatusLabel(item.status)}{item.status === "voided" && item.voidReason && <><br />Motivo: {item.voidReason}</>}</td>
            <td>{item.reference ?? "—"}</td>
            <td>{item.recordedByEmail}</td>
            <td>{item.verifiedByEmail ?? "—"}{item.verifiedAt && <><br />{formatLuandaDateTime(item.verifiedAt)}</>}</td>
            <td>{formatLuandaDateTime(item.createdAt)}</td>
          </tr>)}</tbody>
        </table></div>}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.kicker}>Reservas</p><h2>Pedidos registados nesta semana</h2></div><span>{report.reservations.length} registos</span></div>
        {report.reservations.length === 0 ? <p className={styles.empty}>Não foram criados pedidos de reserva nesta semana.</p> : <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Código</th><th scope="col">Cliente e contacto</th><th scope="col">Quarto / modalidade</th><th scope="col">Entrada e saída</th><th scope="col">Hóspedes</th><th scope="col">Estado</th><th scope="col">Pedido em</th></tr></thead>
          <tbody>{report.reservations.map((item) => <tr key={item.id}>
            <td className={styles.code}>{item.bookingCode}</td>
            <td><strong>{item.guestName}</strong><br />{item.guestPhone}{item.guestEmail && <><br />{item.guestEmail}</>}</td>
            <td>{item.room}<br />{item.stayMode}</td>
            <td>{formatLuandaDateTime(item.checkIn)}<br />até {formatLuandaDateTime(item.checkOut)}</td>
            <td>{item.guestCount}</td>
            <td>{weeklyStatusLabel(item.status)}</td>
            <td>{formatLuandaDateTime(item.createdAt)}</td>
          </tr>)}</tbody>
        </table>{report.reservations.some((item) => item.guestNotes) && <div className={styles.notes}><h3>Observações dos pedidos</h3>{report.reservations.filter((item) => item.guestNotes).map((item) => <p key={item.id}><strong>{item.bookingCode}:</strong> {item.guestNotes}</p>)}</div>}</div>}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><p className={styles.kicker}>Auditoria</p><h2>Atividades registadas nesta semana</h2></div><span>{report.activities.length} eventos</span></div>
        {report.activities.length === 0 ? <p className={styles.empty}>Não foram registadas atividades nesta semana.</p> : <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Data e hora</th><th scope="col">Evento</th><th scope="col">Registo</th><th scope="col">Referência</th><th scope="col">Utilizador</th><th scope="col">Detalhes</th></tr></thead>
          <tbody>{report.activities.map((item) => <tr key={item.id}>
            <td>{formatLuandaDateTime(item.occurredAt)}</td>
            <td>{weeklyEventLabel(item.eventType)}</td>
            <td>{weeklyEntityLabel(item.entityType)}</td>
            <td>{item.reference ?? "—"}</td>
            <td>{item.actorEmail ?? (item.actorId ? `Utilizador ${item.actorId.slice(0, 8)}` : "Sistema")}<br />{item.actorRole ?? ""}</td>
            <td className={styles.details}>{formatDetails(item.details)}</td>
          </tr>)}</tbody>
        </table></div>}
      </section>

      <footer className={styles.footer}>Documento interno. Contém dados pessoais e deve ser guardado apenas em local autorizado pela equipa.</footer>
    </article>}
  </main>;
}

function formatKz(amount: number) {
  return `${new Intl.NumberFormat("pt-PT").format(amount)} Kz`;
}

function Summary({ label, value }: { label: string; value: number }) {
  return <div className={styles.summaryItem}><span>{label}</span><strong>{value}</strong></div>;
}

function formatDetails(details: Record<string, unknown>) {
  const entries = Object.entries(details);
  if (!entries.length) return "—";
  return entries.map(([key, value]) => `${key.replaceAll("_", " ")}: ${typeof value === "string" ? value : JSON.stringify(value)}`).join(" · ");
}
