# Git, ambientes e publicação
## Antes de editar
Verifica raiz, status e branch, por exemplo git rev-parse --show-toplevel, git status --short --branch, git branch --show-current e git log -1 --oneline, se Git disponível. Não alterar trabalho alheio, não apagar nem ocultar alterações do utilizador. Se houver conflito, parar e pedir orientação.
## Isolamento
Usar uma branch independente por ticket quando autorizada, por exemplo improvement/vvr-012-mobile-reservas. O nome da branch base é descoberto, nunca assumido. Chats paralelos que escrevem devem ter worktrees isolados e propriedade clara de ficheiros; se não for possível, edição sequencial. Não mudar de branch num workspace que outro agente esteja a usar.
Não usar git reset --hard, clean destrutivo, force push ou rebase de histórico partilhado. Não fazer commit se não autorizado no fluxo; se autorizado, mensagens pequenas com ID. O Diretor revê diff, conflitos e alterações inesperadas. Não guardar segredos, dumps ou dados de clientes.
## Checklist de release (proposta)
- [ ] Escopo e critérios satisfeitos.
- [ ] Build/testes aplicáveis registados; QA revisto.
- [ ] Segurança/privacidade revista se relevante; sem bloqueadores.
- [ ] Migrações e dependências aprovadas; plano de rollback de código e dados confirmado.
- [ ] Preview isolado aprovado e testado (se disponível); sem base de dados real, notificações ou tracking indesejado.
- [ ] Identificar pipeline que o push/merge dispara, incluindo produção automática.
- [ ] Aprovação explícita para push/merge/deploy e ambiente.
- [ ] Após deploy autorizado: smoke checks não destrutivos e monitorização de erros/fluxos.
## Reversão
Identificar última versão funcional e procedimento real do fornecedor/Git antes de publicar. Rollback de código pode não reverter dados; não reverter migrações automaticamente. Se regressão crítica, recomendar interrupção e recuperação com aprovação. Não alterar configurações remotas por iniciativa própria.
