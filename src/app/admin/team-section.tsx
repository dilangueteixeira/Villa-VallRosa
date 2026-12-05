"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type TeamMember = {
  id: string;
  email: string;
  role: "admin" | "staff";
  active: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  invitedAt: string | null;
  confirmedAt: string | null;
  isCurrentUser: boolean;
};

const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink";

export default function TeamSection({ canWrite }: { canWrite: boolean }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/team", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar a equipa.");
    setMembers(data.members);
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/team", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar a equipa.");
      if (active) setMembers(data.members);
    }).catch(error => { if (active) setMessage(error instanceof Error ? error.message : "Não foi possível carregar a equipa."); });
    return () => { active = false; };
  }, []);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível enviar o convite.");
      setEmail(""); setRole("staff");
      setMessage(`Convite enviado para ${data.email}.`);
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível enviar o convite."); }
    finally { setBusy(false); }
  }

  async function update(member: TeamMember, change: { role?: "admin" | "staff"; active?: boolean }) {
    if (change.active === false && !window.confirm(`Desativar o acesso de ${member.email}?`)) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: member.id, ...change }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível atualizar a conta.");
      await load();
      setMessage("Acesso da equipa atualizado e registado no histórico.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível atualizar a conta."); }
    finally { setBusy(false); }
  }

  const activeCount = members.filter(member => member.active).length;
  return <section className="space-y-5">
    <div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Acessos individuais</p><h2 className="mt-1 font-serif text-2xl text-brown">Equipa e permissões</h2><p className="mt-1 text-xs text-stone">{activeCount} contas ativas · Cada pessoa entra com o seu email e a sua palavra-passe.</p></div>
    {!canWrite&&<p role="status" className="border border-brass/60 bg-champagne/40 px-4 py-3 text-sm text-brown">O acesso local sem autenticação permite consultar a equipa, mas não enviar convites nem alterar permissões. Entre com uma conta administradora autenticada para gerir estes acessos.</p>}
    {message&&<p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.8fr)]">
      <div className="overflow-x-auto border border-sand-deep/80 bg-paper">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-palm/5 text-[10px] uppercase tracking-wider text-stone"><tr><th className="px-4 py-3">Conta</th><th className="px-4 py-3">Função</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Último acesso</th><th className="px-4 py-3"/></tr></thead>
          <tbody>{members.map(member=><tr key={member.id} className="border-t border-sand-deep/50">
            <td className="px-4 py-3"><p className="font-medium text-palm">{member.email}</p><p className="mt-1 text-[10px] text-stone">{member.isCurrentUser?"A sua conta":member.confirmedAt?"Conta registada":member.invitedAt?"Convite pendente":"A aguardar primeiro acesso"}</p></td>
            <td className="px-4 py-3"><select name={`role-${member.id}`} aria-label={`Função de ${member.email}`} disabled={!canWrite||busy||member.isCurrentUser} value={member.role} onChange={event=>void update(member,{role:event.target.value as TeamMember["role"]})} className="min-h-9 rounded border border-sand-deep bg-paper px-2 text-xs"><option value="admin">Administrador</option><option value="staff">Operações</option></select></td>
            <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] ${member.active?"bg-palm-faint text-palm":"bg-sand/70 text-stone"}`}>{member.active?"Ativa":"Desativada"}</span></td>
            <td className="px-4 py-3 text-stone">{member.lastSignInAt?formatDate(member.lastSignInAt):"Nunca"}</td>
            <td className="px-4 py-3 text-right">{!member.isCurrentUser&&<button type="button" disabled={!canWrite||busy} onClick={()=>void update(member,{active:!member.active})} className="rounded border border-sand-deep px-3 py-2 text-[10px] text-brown disabled:opacity-40">{member.active?"Desativar":"Reativar"}</button>}</td>
          </tr>)}{!members.length&&<tr><td colSpan={5} className="px-4 py-10 text-center text-stone">Ainda não há contas de equipa com acesso ao painel.</td></tr>}</tbody>
        </table>
      </div>
      <aside className="space-y-4">
        <form onSubmit={invite} className="border border-sand-deep/80 bg-paper p-4">
          <h3 className="font-serif text-lg text-brown">Convidar pessoa</h3><p className="mt-1 text-xs leading-relaxed text-stone">O Supabase envia um link para a pessoa ativar a conta e definir a sua própria palavra-passe.</p>
          <label className="mt-4 block text-xs text-brown">Email individual<input name="inviteEmail" required type="email" maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} className={field}/></label>
          <label className="mt-3 block text-xs text-brown">Função<select name="inviteRole" value={role} onChange={event=>setRole(event.target.value as "admin"|"staff")} className={field}><option value="staff">Operações</option><option value="admin">Administrador</option></select></label>
          <button disabled={!canWrite||busy} className="mt-4 min-h-10 rounded bg-palm px-4 text-xs text-white disabled:opacity-50">{busy?"A processar…":"Enviar convite"}</button>
        </form>
        <div className="border-l-2 border-brass bg-paper px-4 py-3 text-xs leading-relaxed text-stone"><p className="font-medium text-brown">Funções atuais</p><p className="mt-2"><strong>Administrador:</strong> acesso a reservas, quartos, bloqueios, equipa e configurações disponíveis.</p><p className="mt-2"><strong>Operações:</strong> consulta reservas e calendário; pode tratar pedidos de reserva. Não gere quartos nem contas.</p><p className="mt-2">Desativar remove o acesso ao painel sem apagar o registo histórico da pessoa.</p></div>
      </aside>
    </div>
  </section>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())?"—":new Intl.DateTimeFormat("pt-PT",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Luanda"}).format(date);
}
