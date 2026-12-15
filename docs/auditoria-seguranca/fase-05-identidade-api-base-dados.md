# Fase 5 — Autenticação, APIs e base de dados

**Estado:** Concluída — revisão estática local; configuração remota não verificada
**Data:** 15-12-2026
**Commit analisado:** `2e7313c2` (`main`)
**Alterações na aplicação/base de dados:** Nenhuma
**Testes dinâmicos:** Não executados

## Objetivo e método

Foram revistos os helpers de sessão e autorização, os handlers de autenticação e administração, a divisão de permissões entre administrador e equipa operacional, o uso das chaves do Supabase, e as migrações locais relevantes para RLS, privilégios, RPCs, reservas e histórico de auditoria. As evidências abaixo descrevem o código e os ficheiros locais neste commit; não demonstram que todas as migrações estejam aplicadas nem que o deployment use a mesma configuração.

Não foram lidos valores de `.env.local`, chamadas a Supabase/Vercel, contas, dados de clientes ou registos remotos. Não foram efetuadas alterações de estado nem testes com contas reais. A configuração MFA, claims e privilégios efetivos da base remota permanecem `NOT VERIFIED`.

## Controlos observados

| Área | Estado | Evidência local |
|---|---|---|
| Verificação de identidade nas rotas | PASS | `src/lib/admin-auth.ts:52-66` valida o token com Supabase Auth e exige `app_metadata.role` igual a `admin` ou `staff`, conta ativa e ID válido. A autorização não aceita um papel enviado pelo cliente. |
| Origem e sessão | PASS estático | As rotas de mutação de sessão verificadas exigem origem same-origin. `src/lib/request-guards.mjs` define cookie `HttpOnly`, `SameSite=Strict`, restrito a `/api`, com duração limitada e `Secure` em produção. A eficácia dos headers do deployment não foi confirmada. |
| Bypass de desenvolvimento | PASS | `src/lib/admin-auth.ts:16-49` limita o bypass a desenvolvimento e loopback. Sem ator configurado, o acesso fica somente de leitura. |
| Autorização por função | PARTIAL | As rotas distinguem operações administrativas de operações operacionais. Existe uma incompatibilidade no endpoint de sessão que impede a restauração de sessão `staff` após recarregar a página (SEC-009). |
| MFA | FAIL no código; configuração remota NOT VERIFIED | As rotas validam papel e conta ativa, mas não verificam a claim `aal`/AAL2. A exigência de MFA no projeto Supabase não foi consultada (SEC-008). |
| Limitação de pedidos | PARTIAL | `src/lib/request-security.ts:31-68` usa RPC persistente, HMAC para identificar o cliente e falha fechada em produção quando o controlo falha. A rota de ativação de convite não chama este limitador (SEC-010). |
| Validação de entrada | PASS estático | `readJsonBody` impõe JSON e limites de tamanho; os handlers revistos validam UUIDs, papéis, estados e campos permitidos antes das mutações. A cobertura efetiva de cada caminho não foi exercitada. |
| Permissões em dados privados | PASS limitado às migrações locais | As migrações ativam RLS e revogam acesso de `anon`/`authenticated` nas tabelas operacionais consultadas. O servidor usa a chave privilegiada, que contorna RLS; por isso, as verificações de autorização das rotas são uma fronteira crítica. O estado remoto não foi verificado. |
| Leitura pública | PASS limitado às migrações locais | As políticas públicas observadas só permitem selecionar quartos publicados e modalidades ativas (`20261022151442_quartos_disponibilidade_telegram.sql:252-261`). Não foi consultada a base remota. |
| RPCs privilegiadas | PARTIAL | Funções de escrita relevantes revogam execução a `public`, `anon` e `authenticated` e concedem execução a `service_role`. As funções `SECURITY DEFINER` encontradas fixam `search_path`; a segurança do contexto remoto e a aplicação de todas as migrações não foram confirmadas. |
| Reservas concorrentes | PASS estático | `reservations` e `room_blocks` têm restrições de exclusão GiST por quarto e intervalo `[)`, e os fluxos SQL incluem validação/coordenação por quarto. Nenhum ensaio concorrente foi executado. |
| Histórico de auditoria | PARTIAL | As tabelas são privadas para os papéis públicos, mas `service_role` recebe privilégios de escrita e eliminação nas tabelas de auditoria de reservas e administrativa. Os registos de contactos, em contraste, revogam `UPDATE`, `DELETE` e `TRUNCATE` (SEC-011). |
| Chaves Supabase usadas diretamente | FAIL já registado | Continua aberto o finding SEC-001 da Fase 3: algumas rotas enviam a chave privilegiada também como `Authorization: Bearer`, sem distinguir a chave moderna `sb_secret_` da chave JWT legada. |

## Fronteiras de autorização observadas

| Ator | Acesso previsto no código local |
|---|---|
| Visitante | Consulta conteúdo público, disponibilidade/calendário e submete pedido de reserva. Não existe rota pública para ler fichas de reservas ou dados de clientes. |
| `staff` | Consulta e trata reservas e respetivos registos operacionais; pode gerir contactos/notas. As rotas de reservas limitam as ações permitidas para pedidos pendentes. Não recebe as rotas administrativas de pagamentos, clientes, exports, quartos, equipa e configurações. |
| `admin` | Acesso às funções de gestão do painel, incluindo reservas, pagamentos, clientes, quartos, bloqueios, equipa, definições e exports. |
| Cron | A rota de dispatch verifica um segredo de cron; o estado oficial das reservas continua guardado na base de dados e não depende da mensagem Telegram. |

Esta matriz deriva da escolha entre `requireAdmin` e `requireReservationStaff` nos handlers locais. Não substitui a confirmação dos papéis e das políticas no Supabase remoto.

## APIs e fluxos revistos

- **Públicos:** `availability`, `calendar` e `bookings` validam os dados no servidor e aplicam limites configurados. Os limites encontrados incluem disponibilidade (90/min), calendário (120/min) e criação de pedidos (5/hora), sujeitos à RPC persistente de rate limit.
- **Sessão e recuperação:** login, ativação de convite, recuperação, definição de palavra-passe e logout usam tokens Supabase e respostas sem cache. Login, recuperação e definição de palavra-passe aplicam limites próprios; ativação de convite não aplica um limite explícito.
- **Operações de equipa:** reservas, auditoria por reserva e notas de contacto permitem `staff`/`admin` conforme os handlers; operações de gestão geral usam `requireAdmin`.
- **Dados financeiros e gestão:** pagamentos, métodos de pagamento, clientes, exports, quartos, bloqueios, menu, definições, equipa e atividade global exigem administrador.
- **Credencial privilegiada:** o helper `src/lib/supabase-server.ts` mantém a chave no servidor e distingue a chave moderna da legada. As chamadas diretas identificadas na Fase 3 ainda não seguem essa distinção (SEC-001).

## Base de dados local e concorrência

As migrações locais definem RLS para quartos, modalidades, reservas, bloqueios, auditoria, outboxes, clientes, pagamentos e contactos. As tabelas de reservas e operação revogam os privilégios públicos e autenticados; a aplicação acede a esses dados por handlers de servidor com a chave privilegiada. O modelo reduz a exposição direta do PostgREST público, mas significa que uma falha de autorização na aplicação ou exposição da chave de servidor pode atravessar RLS. A documentação Supabase confirma que chaves `service_role`/secret têm acesso privilegiado e devem permanecer no servidor ([Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)).

As migrações de reservas definem intervalos semiabertos e restrições GiST por quarto para impedir sobreposições entre reservas pendentes/confirmadas e bloqueios. O código local inclui revalidação nas mutações relevantes. A integridade concorrente parece bem apoiada no esquema, mas só um ensaio em staging poderia confirmar o comportamento operacional.

As funções `admin_activity_feed` e `admin_activity_feed_by_day` são `SECURITY DEFINER`, fixam `search_path` para `public, auth, pg_temp` e restringem `EXECUTE` a `service_role`. As funções do outbox de email também fixam `search_path` vazio e restringem execução. A orientação Supabase recomenda preferir `SECURITY INVOKER` e, quando `DEFINER` é necessário, fixar `search_path` e restringir permissões ([Supabase — Database Functions](https://supabase.com/docs/guides/database/functions)).

## Findings desta fase

### SEC-008 — Rotas administrativas não impõem nível MFA

- **Categoria:** autenticação / proteção de contas privilegiadas.
- **Severidade:** Alta, condicionada à decisão de exigir MFA para o painel.
- **Estado:** Omissão confirmada no código; configuração MFA do projeto remoto não verificada.
- **Confiança:** Alta quanto ao código; desconhecida quanto à configuração remota.
- **Localização:** `src/lib/admin-auth.ts:52-66`; verificações de papel em `src/app/api/admin/login/route.ts:33-42`, `src/app/api/admin/activate/route.ts:18-30` e `src/app/api/admin/password/route.ts:19-27`.
- **Evidência redigida:** Os handlers validam o utilizador e os metadados `role`/`admin_active`; não há verificação da claim `aal` nem requisito AAL2 antes de aceitar a sessão administrativa.
- **Causa:** A autorização só considera papel e estado ativo, sem distinguir sessão autenticada por palavra-passe de sessão com segundo fator.
- **Impacto/condição:** Se MFA estiver ativado no Supabase mas não for exigido na aplicação, ou se o requisito de segurança do painel for MFA, uma sessão de nível inferior ainda pode alcançar rotas que usam a chave privilegiada do servidor. O impacto depende da configuração e da política efetiva do projeto.
- **Recomendação:** Definir explicitamente se toda a equipa deve usar MFA; se sim, verificar `aal` no servidor para cada rota administrativa e impedir que sessão AAL1 aceda a operações privilegiadas. Aplicar também o requisito em qualquer política RLS pertinente, sem confiar apenas na interface.
- **Validação segura proposta:** Confirmar a configuração MFA no Supabase e, em staging, verificar que uma sessão sem segundo fator é recusada pelo endpoint e por todas as rotas administrativas; confirmar que uma sessão AAL2 funciona.
- **Esforço/regressão:** Médio; requer política coerente de MFA, fluxo de recuperação e teste da sessão em todos os handlers.
- **Referência:** A documentação Supabase recomenda impor MFA no backend/API ou RLS e verificar a claim AAL ([Supabase — MFA](https://supabase.com/docs/guides/auth/auth-mfa), [JWT claims](https://supabase.com/docs/guides/auth/jwt-fields)).

### SEC-009 — A rota de sessão rejeita utilizadores `staff`

- **Categoria:** controlo de acesso / disponibilidade do painel operacional.
- **Severidade:** Média.
- **Estado:** Confirmado no código; não exercitado no navegador.
- **Confiança:** Alta.
- **Localização:** `src/lib/admin-auth.ts:69-76`; `src/app/api/admin/session/route.ts:5-8`; `src/app/admin/page.tsx:62-72`.
- **Evidência:** Login aceita papel `staff` e a página tem tratamento para esse papel, mas `GET /api/admin/session` chama `requireAdmin`, que devolve somente utilizadores com papel `admin`.
- **Causa:** O endpoint de sessão aplica uma guarda mais restritiva do que o login e o próprio painel.
- **Impacto:** Uma pessoa `staff` pode autenticar-se e usar o painel até recarregar; depois da recarga, o endpoint responde 401 e a interface não restaura a sessão operacional.
- **Recomendação:** Usar `requireReservationStaff` no endpoint de sessão e manter as secções e ações limitadas à função `staff` no cliente e, sobretudo, em cada API.
- **Validação segura proposta:** Em staging, iniciar sessão com conta sintética `staff`, recarregar o painel e confirmar acesso apenas às funções operacionais autorizadas; confirmar que uma conta sem papel continua a receber 401.
- **Esforço/regressão:** Baixo; validar navegação e endpoints protegidos para ambos os papéis.

### SEC-010 — Ativação de convite sem rate limit explícito

- **Categoria:** proteção contra abuso / disponibilidade.
- **Severidade:** Baixa.
- **Estado:** Confirmado por inspeção do handler.
- **Confiança:** Alta.
- **Localização:** `src/app/api/admin/activate/route.ts:5-22`.
- **Evidência:** A rota limita tamanho e formato do pedido, exige same-origin e valida o token consultando Supabase Auth, mas não chama `rateLimitResponse`; um token inválido pode desencadear uma chamada externa por pedido.
- **Causa:** O fluxo de ativação não foi ligado ao limitador persistente aplicado às rotas de login e recuperação.
- **Impacto/condição:** Repetições podem consumir invocações serverless e chamadas de autenticação. O impacto depende da exposição do endpoint, quotas e limites do fornecedor; same-origin não impede clientes automatizados de enviarem pedidos próprios.
- **Recomendação:** Adicionar limite persistente por IP/endpoint antes da chamada a Supabase, com resposta genérica e comportamento fail-closed em produção.
- **Validação segura proposta:** Confirmar em staging que pedidos acima do limite recebem 429/503 e que os pedidos válidos continuam a ativar uma conta autorizada; não fazer flood contra produção.
- **Esforço/regressão:** Baixo.

### SEC-011 — Privilégios da chave de servidor permitem alterar o histórico de auditoria

- **Categoria:** integridade e não repúdio dos registos.
- **Severidade:** Média.
- **Estado:** Confirmado nas migrações locais; estado remoto não verificado.
- **Confiança:** Alta quanto às migrações presentes.
- **Localização:** `supabase/migrations/20261022151442_quartos_disponibilidade_telegram.sql:256-270` (`reservation_audit`); `supabase/migrations/20261205115254_admin_equipa_historico_global.sql:22-25` (`admin_audit_log`).
- **Evidência redigida:** As duas tabelas ativam RLS e revogam acesso de `anon`/`authenticated`, mas concedem `ALL` a `service_role`. Uma migração posterior protege `contact_logs` contra `UPDATE`, `DELETE` e `TRUNCATE`, mostrando que o projeto já usa append-only para esse tipo de histórico.
- **Causa:** A chave de serviço recebeu privilégios amplos nas tabelas de auditoria, sem uma restrição de escrita somente por inserção.
- **Impacto/condição:** Código servidor comprometido ou uma chamada privilegiada incorreta pode alterar ou apagar eventos de auditoria, reduzindo a capacidade de reconstruir ações após um incidente. Não significa que uma rota pública possa fazê-lo diretamente.
- **Recomendação:** Confirmar quais operações de auditoria a aplicação realmente precisa e, se compatível, reduzir privilégios para leitura/inserção, bloquear `UPDATE`/`DELETE`/`TRUNCATE` e proteger sequências conforme necessário. Para maior resistência a adulteração, replicar eventos para um destino externo com retenção independente.
- **Validação segura proposta:** Rever todas as rotas e funções que escrevem os históricos; numa migration de staging, demonstrar que inserção autorizada continua funcional e que alteração/remoção é recusada. Não aplicar mudanças à base remota durante esta auditoria.
- **Esforço/regressão:** Médio; exports e fluxos de escrita devem continuar a funcionar após a redução de permissões.

## Findings anteriores ainda abertos relevantes

- **SEC-001 (Fase 3):** chamadas diretas a PostgREST em rotas administrativas ainda enviam a chave Supabase como `Authorization: Bearer` sem distinguir o formato de chave moderno. O efeito depende da configuração Vercel, que não foi consultada.
- **SEC-002 (Fase 3):** a proteção do último administrador continua dividida entre leitura da lista e atualização de metadados, sem operação atómica; permanece uma condição de corrida.
- **SEC-003 (Fase 3):** o helper RPC não define timeout por omissão.
- **SEC-004 (Fase 4):** validade/rotação de credenciais em objetos do ref local de backup e eventual publicação remota continuam por confirmar.

Estes itens foram apenas reavaliados para confirmar que continuam visíveis no código/histórico local. Não foram renumerados nem repetidos como findings desta fase.

## Cobertura e limitações

| Domínio | Estado | Limite desta conclusão |
|---|---|---|
| Código de sessão, login, ativação e autorização | PASS/PARTIAL/FAIL conforme tabela e SEC-008–010 | Apenas inspeção estática; sem autenticação real. |
| API e separação de funções | PARTIAL | Não foram exercitados todos os handlers nem feitas tentativas com papéis reais. |
| RLS, grants, funções e triggers locais | PARTIAL | Inspeção das migrações versionadas; sem introspeção da base remota nem confirmação de migrações aplicadas. |
| AAL/MFA e políticas de autenticação Supabase | NOT VERIFIED | Requer acesso autorizado à configuração do projeto. |
| Chaves/roles e permissões do deployment | NOT VERIFIED | Não foi consultada Vercel nem lido qualquer segredo local. |
| Corridas e isolamento concorrente | PASS estático / NOT VERIFIED em execução | Restrições visíveis no SQL; sem ensaio concorrente de staging. |

**Resumo:** Foram registados quatro findings nesta fase: MFA não imposto pelo código (SEC-008), incompatibilidade de sessão `staff` (SEC-009), ativação sem limite explícito (SEC-010) e mutabilidade dos históricos sob a chave de servidor (SEC-011). O modelo local protege as tabelas operacionais contra acesso direto de papéis públicos e inclui restrições de sobreposição de reservas, mas a chave privilegiada torna essencial a autorização dos handlers. O estado real do Supabase e do deployment permanece desconhecido.

**Próximo passo:** tratar SEC-008–011 em branch/staging e confirmar SEC-001/002; depois, realizar as verificações dinâmicas autorizadas previstas na Fase 9. Não aplicar migrations ou testar contas de produção nesta fase.
