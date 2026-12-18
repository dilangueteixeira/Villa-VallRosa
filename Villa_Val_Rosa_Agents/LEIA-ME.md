# Villa Val Rosa Resort | Equipa Codex
Configuração inicial, 18/12/2026. Não contém código do website, valores de credenciais ou auditoria realizada. O projeto não foi inspecionado.
## Instalação segura no Windows / Codex Desktop
1. Extrai o ZIP **fora** do repositório (por exemplo em Downloads). Guarda/commit as alterações próprias que pretendes preservar segundo o teu fluxo normal.
2. Localiza a raiz do projeto que abres no Codex (normalmente contém a pasta oculta .git, ou pertence ao worktree Git).
3. Copia o **conteúdo** de Villa_Val_Rosa_Agents para essa raiz: AGENTS.md, agents/, .codex/agents/, docs/resort-agents/ e prompts/resort-agents/. Este LEIA-ME é opcional. Mostra ficheiros ocultos caso necessário. Não substituas a pasta .codex inteira.
4. Se um destino já existir (incluindo AGENTS.md, roles, docs ou configuração TOML), NÃO sobrescrevas. Compara e integra manualmente ou pede ao Codex para conciliar os dois, preservando regras existentes. Se existir AGENTS.override.md ativo, resolve a precedência antes de iniciar. Não alteres config.toml global ou do projeto para instalar este pacote.
5. Revê o diff Git, confirma que só foram adicionadas/conciliadas instruções. Abre o projeto na aplicação Codex, num novo chat a partir da raiz.
6. Cola prompts/resort-agents/00-verificar-configuracao.md. Depois cola 01-auditoria-inicial.md. Não autoriza ainda alterações do site.
## Dois níveis de configuração
AGENTS.md: regras duradouras lidas pelo Codex quando aplicáveis. agents/: dez papéis Markdown legíveis e utilizáveis como fallback. .codex/agents/: dez perfis TOML nativos, um por especialidade, com nomes resort_*. Os TOML são perfis de projeto; não arrancam processos automaticamente. O chat principal atua como Diretor. Se pedires delegação, pode usar os perfis disponíveis. Os papéis Markdown não são agentes executáveis por si só.
Os perfis não fixam modelo, nível de raciocínio ou permissões para manter compatibilidade e herdar opções do chat principal. Usa a configuração de permissões do Codex adequada; instruções em texto não são bloqueios técnicos. Não instalamos plugins ou serviços pagos.
Se a tua versão não carregar perfis personalizados, abre um chat novo após atualização, confirma que a raiz e instruções estão corretas. Se continuar indisponível, usa os papéis Markdown sequencialmente ou em chats distintos sem edição concorrente. Não confundir definição de papel com agente efetivamente em execução.
## Fluxo
Auditoria → backlog priorizado → autorização de implementação → branch isolada → testes → revisão QA/segurança → autorização de preview/release → monitorização.
Nenhum deploy real ou push está autorizado por este pacote. Para poupar utilização, utiliza no máximo 3 especialistas simultâneos por vaga, habitualmente 1–2. Não é uma configuração de limite técnico de tokens.
## Referências oficiais
- https://learn.chatgpt.com/docs/agent-configuration/agents-md
- https://learn.chatgpt.com/docs/agent-configuration/subagents
A configuração foi preparada com base nas instruções públicas consultadas em 18/12/2026. Teste de carregamento no Codex do proprietário ainda necessário.
