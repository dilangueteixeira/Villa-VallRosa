# Fase 3 — Revisão estática do código

**Estado:** Concluída — revisão estática local
**Data:** 11-12-2026
**Commit analisado:** `d329167c` (`main`)
**Alterações na aplicação:** Nenhuma
**Testes dinâmicos:** Não executados

## Objetivo e método

Foi feita uma leitura estática dos handlers de API, bibliotecas de autenticação e validação, integração Supabase, exportações, notificações, proxy/CSP e configurações de headers. A revisão procurou acompanhar entradas externas até às decisões de autorização, operações de dados e respostas/logs.

Foram inspecionados os 23 handlers de API existentes, com atenção especial às rotas públicas de disponibilidade, calendário e pedidos de reserva, às rotas administrativas e ao endpoint de notificações agendadas. A revisão não chamou serviços externos, não consultou dados de produção e não alterou código, configuração ou base de dados.

## Controlos observados

| Área | Estado | Evidência local |
|---|---|---|
| Sessão administrativa | PASS | `src/lib/request-guards.mjs:68-89` define cookie `HttpOnly`, `SameSite=Strict`, `Path=/api`, duração limitada e `Secure` em produção. `src/lib/admin-auth.ts:52-65` valida o token com Supabase Auth, exige papel `admin`/`staff` e rejeita contas inativas. |
| Bypass local | PASS | `src/lib/admin-auth.ts:16-49` limita o bypass a desenvolvimento e loopback; sem ator configurado, o bypass é somente de leitura. |
| JSON e limites de entrada | PASS | `src/lib/request-guards.mjs:1-39` exige JSON, limita bytes declarados e efetivamente lidos, rejeita JSON inválido e objetos que não sejam mapas. |
| Datas, UUIDs e origem | PASS | `src/lib/request-guards.mjs:41-66` valida formato e calendário de datas, UUIDs e origem same-origin; a verificação de origem falha fechada quando falta `Origin`. |
| Limitação de pedidos | PARTIAL | `src/lib/request-security.ts:31-68` mantém limites persistentes por RPC, usa HMAC para o identificador do cliente, usa fallback em memória apenas em desenvolvimento e falha fechada em produção quando o controlo não está disponível. A configuração remota do RPC e a cobertura efetiva por endpoint não foram testadas. |
| Respostas privadas | PASS | `src/lib/request-guards.mjs:91-95` aplica `Cache-Control: no-store, private` às respostas administrativas que usam o helper. As rotas avaliadas usam também `cache: "no-store"` nas leituras sensíveis. |
| CSP e headers | PARTIAL | `src/proxy.ts:4-30` cria nonce por pedido, restringe scripts, define `frame-ancestors`, `object-src`, `base-uri` e `form-action`. `style-src-attr 'unsafe-inline'` permanece permitido. `next.config.ts:12-22` define `nosniff`, Referrer-Policy, X-Frame-Options, Permissions-Policy e HSTS em produção. Headers reais do deployment não foram confirmados. |
| Injeção HTML/DOM | PASS estático | Não foram encontrados `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML` nem `document.write` em `src`. Valores dinâmicos destinados a mensagens HTML de Telegram/email passam por escaping nos helpers revistos. |
| Injeção CSV | PASS estático | A exportação semanal é apenas administrativa, não usa cache público, limita cada consulta a 10.000 registos e neutraliza valores iniciados por whitespace ou `=`, `+`, `-`, `@` antes de gerar CSV. |
| Consultas e filtros | PARTIAL | Recursos e colunas das consultas PostgREST observadas são definidos no servidor; filtros e intervalos usam `URLSearchParams`. Não foi identificada uma entrada que controle diretamente SQL ou um nome de recurso. Não se confirmou a definição/aplicação remota de todas as funções SQL/RPC. |
| Uploads | NOT APPLICABLE | Não foi identificado fluxo de upload nos handlers e componentes revistos. |
| SSRF/redirects externos | PARTIAL | Os destinos de Telegram, SMTP e Supabase são montados a partir de URLs de serviço/configuração, não de URLs fornecidos pelo visitante. A validade e restrição dos valores de ambiente em produção não foram verificadas. |
| Erros e logs | PASS estático | Os handlers revistos usam mensagens genéricas nas respostas e `safeErrorTag` para reduzir detalhes em logs; a eficácia depende da consistência de cada rota e não foi observada em produção. |

## Findings

### SEC-001 — Chave Supabase moderna também enviada como Bearer

- **Categoria:** configuração de integração / disponibilidade de funcionalidades administrativas.
- **Severidade:** Média.
- **Estado:** Confirmado no código; impacto em execução depende da chave configurada.
- **Confiança:** Alta.
- **Localização:** `src/lib/supabase-server.ts:3-10,13-43`; chamadas diretas em `src/lib/supabase-auth-admin.ts:17-23`, `src/app/api/admin/customers/route.ts:56-58`, `src/app/api/admin/exports/route.ts:76-88`, `src/app/api/admin/payments/route.ts:34-36`, `src/app/api/admin/conversations/route.ts:31-33`, `src/app/api/admin/overview/route.ts:10-18` e `src/app/api/admin/reservations/route.ts:59-84`.
- **Evidência:** O helper central identifica `SUPABASE_SECRET_KEY` e, para a chave moderna, envia apenas `apikey`; só adiciona `Authorization: Bearer` para a chave legada `SUPABASE_SERVICE_ROLE_KEY`. As chamadas diretas listadas enviam sempre a mesma chave nos dois headers.
- **Causa:** Essas chamadas não usam o helper centralizado que distingue os formatos de chave.
- **Impacto/condição:** Se o deployment usa uma chave moderna `sb_secret_…`, o gateway pode tentar interpretar esse valor como JWT no header `Authorization` e rejeitar o pedido. Isso pode afetar listagens administrativas, exports e operações de gestão de utilizadores. O formato efetivo configurado em Vercel não foi verificado, portanto não se afirma que o erro já ocorra no site.
- **Recomendação:** Uniformizar as chamadas para passar pelo helper central ou aplicar a mesma regra: chave moderna somente em `apikey`; chave legada também em `Authorization`. Depois, validar as funções afetadas num ambiente de staging com a configuração usada em produção.
- **Validação segura proposta:** Confirmar a classe da chave sem imprimir o seu valor; fazer chamadas controladas de leitura às rotas afetadas em staging com chave moderna e, se ainda suportada, chave legada. Não executar contra produção nesta fase.
- **Esforço/regressão:** Baixo; verificar todas as chamadas diretas e evitar regressão de compatibilidade com instalações que ainda usam a chave legada.
- **Referência:** [Migração das chaves de API Supabase](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys).

### SEC-002 — Proteção do último administrador não é atómica

- **Categoria:** disponibilidade do painel / concorrência na gestão de permissões.
- **Severidade:** Média.
- **Estado:** Caminho de corrida visível no código; não exercitado.
- **Confiança:** Alta.
- **Localização:** `src/app/api/admin/team/route.ts:115-136`.
- **Evidência:** A rota lista os utilizadores, calcula a quantidade de administradores ativos e recusa a alteração quando o alvo é o último. Em seguida, atualiza os metadados do utilizador numa chamada separada ao Supabase Auth.
- **Causa:** A verificação da quantidade e a alteração de papel/estado não partilham uma operação atómica nem um bloqueio coordenado.
- **Impacto/condição:** Se houver pelo menos dois administradores ativos e chegarem alterações concorrentes para desativar/rebaixar administradores diferentes, ambas podem observar a contagem inicial e passar a verificação. O resultado possível é ficar sem administrador ativo, impedindo a gestão normal do painel.
- **Recomendação:** Tornar o controlo e a alteração serializados num registo de equipa autoritativo com transação/lock, ou mecanismo equivalente que garanta uma única decisão concorrente. A auditoria/rollback atual não elimina a corrida entre os pedidos.
- **Validação segura proposta:** Usar duas contas administradoras sintéticas em staging, iniciar duas alterações concorrentes e confirmar que pelo menos uma é recusada e permanece um administrador ativo.
- **Esforço/regressão:** Médio; requer definir fonte de verdade e comportamento de concorrência para a equipa.

### SEC-003 — Chamadas RPC sem timeout padrão

- **Categoria:** resiliência e disponibilidade serverless.
- **Severidade:** Baixa.
- **Estado:** Ausência de timeout confirmada no helper; impacto em execução não verificado.
- **Confiança:** Alta.
- **Localização:** `src/lib/supabase-server.ts:13-29`; `supabaseRest` em `src/lib/supabase-server.ts:32-46` aceita `signal` opcional via `init`, mas não aplica timeout por padrão.
- **Evidência:** `supabaseRpc` chama `fetch` sem `AbortSignal` ou limite temporal. Vários fluxos de booking, disponibilidade, administração e notificações usam esse helper. Algumas chamadas diretas, como a consulta de exportação semanal, definem timeout explícito, mas isso não protege os RPCs comuns.
- **Causa:** Não há deadline padrão no wrapper de acesso ao Supabase.
- **Impacto/condição:** Uma ligação que fique pendurada pode manter uma função serverless ocupada até ao limite da plataforma, aumentar latência/custos ou provocar falhas por timeout. Para operações de escrita, um timeout local pode deixar o resultado remoto ambíguo, pelo que a repetição automática precisa de idempotência.
- **Recomendação:** Definir timeout configurável e coerente no cliente de servidor, permitir que o chamador forneça um `AbortSignal`, e tratar separadamente timeout em operações de leitura e escrita. Preservar idempotência antes de repetir qualquer mutação.
- **Validação segura proposta:** Simular latência/indisponibilidade de Supabase em ambiente local ou staging e confirmar deadline, resposta controlada e ausência de duplicação em operações idempotentes.
- **Esforço/regressão:** Baixo a médio; rever os fluxos de escrita que podem terminar no servidor remoto mesmo depois do timeout do cliente.

## Cobertura de rotas e fluxos

- As rotas públicas de disponibilidade, calendário e criação de pedidos aplicam validação e limitação de pedidos no servidor; o banco continua a ser a fonte de verdade para as operações de reserva.
- As rotas administrativas avaliadas verificam utilizador autenticado e papel antes das operações. A proteção de origem e a limitação de pedidos variam por rota e ficam também para validação na Fase 5.
- O endpoint de cron verifica o segredo de cron; os handlers de notificação mantêm o envio separado do estado oficial da reserva.
- Não foi identificado SQL construído com texto bruto fornecido pelo visitante nem renderização DOM explícita com HTML não confiável.
- A revisão estática não valida RLS, privilégios ou conteúdo real das funções SQL na base remota. Também não confirma que todas as migrações estejam aplicadas.

## Resultado e limitações

**Resumo:** Foram registados três findings para triagem: uma divergência real no envio de chaves Supabase modernas em chamadas diretas, uma corrida possível ao proteger o último administrador e ausência de timeout padrão no wrapper RPC. A revisão também encontrou controlos úteis de sessão, validação, rate limiting, respostas privadas, exportação CSV e CSP.

**Arquivos analisados:** `src/app/api/**`, `src/lib/**`, `src/proxy.ts`, `next.config.ts`, componentes de booking e partes do painel administrativo, com foco nos locais listados acima.

**Limitações:** Revisão somente de leitura e estática; sem testes, requests externos, acesso à Vercel, Supabase remoto, logs ou configuração efetiva das variáveis. A presença de controlos no código não prova que estejam ativos no deployment. As conclusões devem ser revalidadas após correções e nas fases de testes autorizados.

**Próximo passo:** Fase 4 — dependências, segredos, repositório e pipeline.
