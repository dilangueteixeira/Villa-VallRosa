"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const field = "mt-1 min-h-11 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function ActivateAdminAccountPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [flow, setFlow] = useState<"invite" | "recovery" | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const accessToken = fragment.get("access_token");
    const expiresIn = Number(fragment.get("expires_in"));
    const linkType = fragment.get("type");
    window.history.replaceState({}, "", window.location.pathname);
    if (!accessToken || (linkType !== "invite" && linkType !== "recovery")) {
      queueMicrotask(() => {
        if (active) {
          setMessage("Este link é inválido ou expirou. Peça um novo link de acesso ou recuperação.");
          setReady(true);
        }
      });
      return () => { active = false; };
    }
    setFlow(linkType);
    void fetch("/api/admin/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, expiresIn, type: linkType }),
    }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível validar o link.");
      if (active) setEmail(data.email ?? "");
    }).catch(error => {
      if (active) setMessage(error instanceof Error ? error.message : "Não foi possível validar o link.");
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  async function setPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirmation") ?? "");
    if (password.length < 8) { setMessage("Use pelo menos 8 caracteres."); return; }
    if (password !== confirmation) { setMessage("As palavras-passe não coincidem."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível definir a palavra-passe.");
      router.push("/admin");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível definir a palavra-passe.");
    } finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center bg-ivory px-5 py-12 text-ink">
    <section className="w-full max-w-md border border-sand-deep bg-paper p-7 shadow-sm">
      <p className="font-meta text-xs uppercase tracking-[.18em] text-gold">Villa Valrosa Resort</p>
      <h1 className="mt-2 font-serif text-3xl text-palm">{flow === "recovery" ? "Recuperar acesso" : "Ativar acesso"}</h1>
      {!ready ? <p className="mt-4 text-sm text-stone">A validar o link…</p> : email ? <>
        <p className="mt-3 text-sm text-stone">Conta: <span className="font-medium text-brown">{email}</span></p>
        <p className="mt-2 text-sm text-stone">{flow === "recovery" ? "Defina uma nova palavra-passe para continuar." : "Defina uma palavra-passe para ativar o acesso."}</p>
        <form onSubmit={setPassword} className="mt-6 space-y-4">
          <label className="block text-sm text-brown">Nova palavra-passe<input name="password" type="password" minLength={8} maxLength={512} autoComplete="new-password" required className={field}/></label>
          <label className="block text-sm text-brown">Confirmar palavra-passe<input name="confirmation" type="password" minLength={8} maxLength={512} autoComplete="new-password" required className={field}/></label>
          <button disabled={busy} className="min-h-11 rounded bg-palm px-5 text-sm text-white disabled:opacity-60">{busy ? "A guardar…" : flow === "recovery" ? "Guardar nova palavra-passe" : "Definir palavra-passe"}</button>
        </form>
      </> : null}
      {message && <p role="status" className="mt-4 text-sm text-terracotta">{message}</p>}
    </section>
  </main>;
}
