# Auditoria de segurança e prontidão

Este dossier acompanha, fase a fase, a auditoria solicitada em `docs/SECURITY-AUDIT.md` e no prompt completo da auditoria. Regista o que foi inspecionado, a evidência encontrada, limitações e decisões. Não substitui a validação do ambiente publicado.

## Regras de trabalho

- A auditoria é somente de leitura. Não alterar código, configurações, variáveis, base de dados, migrações aplicadas, deployments nem contas de fornecedores.
- Não revelar valores de tokens, passwords, chaves, dados pessoais ou conteúdo de `.env.local` no dossier, terminal ou relatório.
- Não enviar código ou dados do projeto a serviços externos sem autorização.
- Usar dados sintéticos em verificações locais. Testes contra produção, testes com custo ou alterações de estado precisam de autorização explícita.
- Distinguir sempre código local, estado confirmado de produção, inferências e itens não verificados.
- Não concluir que o sistema está seguro com base apenas na ausência de findings.

## Fases e estado

| Fase | Documento | Estado em 15-12-2026 |
|---|---|---|
| 1 — Arquitetura e superfície de ataque | [fase-01-arquitetura.md](fase-01-arquitetura.md) | Concluída, inspeção local |
| 2 — Modelação de ameaças | [fase-02-ameacas.md](fase-02-ameacas.md) | Concluída, hipóteses para validação técnica |
| 3 — Revisão estática do código | [fase-03-revisao-estatica.md](fase-03-revisao-estatica.md) | Concluída, findings registados |
| 4 — Dependências e segredos | [fase-04-dependencias-segredos.md](fase-04-dependencias-segredos.md) | Concluída, findings registados; rotação a confirmar pelo proprietário |
| 5 — Autenticação, APIs e base de dados | [fase-05-identidade-api-base-dados.md](fase-05-identidade-api-base-dados.md) | Concluída, revisão estática local; Supabase/Vercel remotos não verificados |
| 6 — Infraestrutura e fornecedores | [fase-06-infraestrutura.md](fase-06-infraestrutura.md) | Por iniciar |
| 7 — Resiliência, desempenho e custos | [fase-07-resiliencia-custos.md](fase-07-resiliencia-custos.md) | Por iniciar |
| 8 — Privacidade, monitorização e recuperação | [fase-08-privacidade-recuperacao.md](fase-08-privacidade-recuperacao.md) | Por iniciar |
| 9 — Plano de testes e verificações autorizadas | [fase-09-testes.md](fase-09-testes.md) | Por iniciar |
| 10 — Consolidação dos findings | [fase-10-consolidacao.md](fase-10-consolidacao.md) | Por iniciar |
| 11 — Relatório e roadmap | [fase-11-relatorio-final.md](fase-11-relatorio-final.md) | Por iniciar |

## Cobertura do prompt

| Secções do prompt | Fase deste dossier |
|---|---|
| 1–5: função, objetivos, regras, referências e arquitetura | Fase 1 e regras deste índice |
| 6: STRIDE e ativos | Fase 2 |
| 7–15: identidade, sessões, inputs, XSS, headers, CORS/CSRF, APIs e base de dados | Fases 3 e 5 |
| 16, 20–22: segredos, dependências, GitHub/CI e ficheiros | Fase 4 |
| 17–19, 27–30, 32: bots, custos, Vercel, cache, erros, desempenho e falhas | Fases 6 e 7 |
| 23–26: formulários, integrações, lógica de negócio e concorrência | Fases 3, 5 e 7 |
| 33–36: privacidade, logs, backups e resposta a incidentes | Fase 8 |
| 37–38: ferramentas e verificação externa | Fase 9 |
| 39–41: classificação, formato e matriz de cobertura | Fase 10 |
| 42–46: relatório, avaliação, prontidão e execução | Fase 11 |

## Como registar cada fase

Atualizar o documento da fase com data e commit analisado. Cada verificação deve apontar para evidência concreta (ficheiro/linhas, configuração confirmada, resultado de comando ou documento). Se não foi possível verificar, usar `NOT VERIFIED` e explicar o que falta. Registar `NOT APPLICABLE` com a razão; não deixar áreas sem estado.

Estados de controlo: `PASS`, `FAIL`, `PARTIAL`, `NOT VERIFIED`, `NOT APPLICABLE`.

Findings usam IDs sequenciais `SEC-001`, `SEC-002`, etc. Um finding deve conter pelo menos: estado de confirmação, confiança, severidade, localização, evidência redigida, causa, impacto, recomendação e forma segura de validação. Não colocar segredos ou dados reais de clientes em exemplos.

## Acompanhamento das correções

O estado e as dependências para remediar SEC-001–SEC-011 estão em [correcoes.md](correcoes.md). O registo distingue código local, migrations ainda não aplicadas, ações do proprietário e validação pendente.

## Limites atuais

O dossier foi criado dentro do repositório local `Villa-VallRosa`. Até agora a auditoria consultou apenas ficheiros locais; não confirma a configuração Vercel, a base Supabase remota, o estado das credenciais rodadas ou os controlos das contas de fornecedores. O relatório antigo `docs/SECURITY-AUDIT.md` é histórico e não deve ser tratado como avaliação atual.
