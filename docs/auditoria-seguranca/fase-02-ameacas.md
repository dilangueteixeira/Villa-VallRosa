# Fase 2 — Modelação de ameaças

**Estado:** Concluída — modelação estática baseada na Fase 1  
**Data:** 11-12-2026  
**Branch e commit:** `main`, `315dfeb8`  
**Testes dinâmicos ou alterações:** não executados

## Objetivo e método

Foram identificados ativos, atores e fronteiras de confiança e modelados cenários STRIDE específicos do fluxo atual. Os cenários abaixo são **hipóteses de ameaça para validar**; não são findings confirmados nem prova de que uma exploração seja possível. As validações técnicas pertencem às Fases 3–9.

## Ativos prioritários

| ID | Ativo | Impacto principal se comprometido |
|---|---|---|
| A-01 | Conta administrativa, cookie e `app_metadata` de papel/estado | Tomada do painel, alteração de reservas, equipa e configurações |
| A-02 | Dados de hóspedes: nome, telefone, email e notas | Exposição de dados pessoais e fraude/contacto abusivo |
| A-03 | Reservas, disponibilidade, bloqueios e retenções | Dupla reserva, perda de receita ou alteração indevida de estadias |
| A-04 | Registos de pagamento manual e auditoria | Manipulação financeira, disputa e perda de rastreabilidade |
| A-05 | Chaves de serviço Supabase, SMTP, Telegram e segredo Cron | Acesso privilegiado, envio indevido, abuso e custos |
| A-06 | Disponibilidade do site, banco, APIs e fila | Interrupção do pedido e da operação diária |
| A-07 | Dados públicos e configurações do resort/cardápio | Conteúdo incorreto, fraude de contacto ou perda de confiança |

## Atores e fronteiras

**Atores considerados:** visitante anónimo, bot/automação, utilizador `staff`, utilizador `admin`, credencial/sessão comprometida, serviço externo comprometido e operador de infraestrutura.

```mermaid
flowchart LR
  Guest[Visitante não autenticado] -->|HTTPS e dados do pedido| App[Next.js / Vercel]
  Staff[Admin ou staff] -->|cookie de sessão| App
  Cron[Vercel Cron] -->|Bearer CRON_SECRET| Dispatch[Endpoint de despacho]
  App -->|chave de servidor e RPC/REST| DB[Supabase Auth e PostgreSQL]
  Dispatch -->|reclama itens da outbox| DB
  App -->|mensagem operacional| TG[Telegram]
  App -->|email ao cliente| SMTP[Servidor SMTP]
```

1. **Browser → Vercel:** visitantes enviam pesquisa e pedidos; utilizadores do painel enviam ações autenticadas.
2. **Vercel → Supabase:** o servidor consulta Auth e usa REST/RPC com uma credencial privilegiada; esta é uma fronteira de alto impacto.
3. **Cron → endpoint → outbox:** o dispatcher requer `CRON_SECRET`; os eventos de notificação ficam no banco antes do envio.
4. **Vercel → Telegram/SMTP:** dados saem do ambiente para serviços externos; a entrega pode falhar ou repetir.
5. **Painéis de fornecedores:** Vercel, Supabase, GitHub e SMTP têm configurações que não são observáveis no repositório e permanecem por verificar.

## Registo STRIDE

| ID | Categoria | Cenário de ameaça | Controles observados no código/migrações | Validação ainda necessária | Prioridade de investigação |
|---|---|---|---|---|---|
| THR-01 | Spoofing | Um atacante obtém password, token ou cookie administrativo e age como membro da equipa. | Login consulta Supabase Auth; papel é lido de `app_metadata`; cookie é `HttpOnly`, `SameSite=Strict`, `Secure` em produção; há limite de tentativas. | Confirmar MFA, política de password, rotação de credenciais previamente partilhadas, revogação/expiração efetiva e configurações Auth. | Alta |
| THR-02 | Spoofing | Um terceiro invoca o dispatcher como se fosse o Cron e tenta drenar/repetir notificações. | `/api/notifications/dispatch` compara `Authorization: Bearer` com `CRON_SECRET`; agenda local está em `vercel.json`. | Verificar segredo e proteção do endpoint na Vercel, logs de invocações e exposição do segredo em deployment/histórico. | Média |
| THR-03 | Tampering | Um visitante manipula quarto, data, modalidade, hóspedes ou chave de repetição para criar pedido inválido ou duplicado. | API valida UUID, datas, modalidade, hóspedes e campos; limita tamanho/cadência; migração declara validação SQL, idempotência e verificação de disponibilidade. | Rever todos os caminhos de criação, comparar validação API/SQL e confirmar aplicação das migrações no Supabase. | Alta |
| THR-04 | Tampering | Uma ação administrativa altera estado, motivo, quarto, datas, método ou valor de pagamento sem autorização ou auditoria correta. | Rotas chamam guardas de papel; escritas verificam origem e limites; RPCs de pagamentos e configurações declaram validação de ator e gravação de auditoria. | Rever todas as rotas e RPCs, verificar campos aceites e confirmar que o papel passado ao SQL vem sempre da sessão validada no servidor. | Alta |
| THR-05 | Repudiation | Um utilizador nega uma confirmação, cancelamento, reagendamento, alteração de pagamento ou contacto. | Existem `reservation_audit`, `admin_audit_log`, campos de ator em pagamentos e `contact_logs`; há uma migração que impede mutação de contactos. | Confirmar cobertura de cada operação, imutabilidade/retensão do restante histórico, identidade do ator e disponibilidade dos registos após falha. | Média |
| THR-06 | Information Disclosure | Um visitante ou membro da equipa consulta reservas, clientes, pagamentos ou exports que não lhe pertencem. | Dados administrativos são consultados por APIs Next; rotas declaram `requireAdmin` ou `requireReservationStaff`; tabelas sensíveis têm revogações/grants nas migrações locais. | Fazer revisão endpoint a endpoint e confirmar RLS/grants reais, queries, filtros, exportações e permissões de staff/admin. | Alta |
| THR-07 | Information Disclosure | Chave privilegiada aparece no bundle, em commit, log, resposta de erro ou ambiente exposto. | Chaves de serviço são lidas por módulos marcados `server-only`; erros usam tags seguras; `.env.local` está ignorado localmente. | Inspecionar bundle e histórico Git local/remoto com saída redigida; confirmar escopos das variáveis Vercel. Rotação das credenciais partilhadas continua não verificada. | Alta |
| THR-08 | Information Disclosure | Mensagens ou emails incluem dados excessivos, link administrativo acessível ou detalhes pessoais em logs. | A mensagem Telegram observada usa código, quarto, modalidade, datas, estado e link; emails incluem informação da reserva; erros de envio usam tags. | Rever cada template, HTML escaping, destinatários, segurança do link, retenção e logging real. Confirmar SMTP/Telegram configurados. | Média |
| THR-09 | Denial of Service | Bots fazem pesquisas/pedidos repetidos, degradam Supabase ou geram invocações serverless. | APIs públicas têm limites no código e a migração declara rate limit no PostgreSQL; pesquisa e pedido validam entrada. | Verificar implementação, chave/identificação de cliente, limites reais, custos e alertas; testar somente local/staging autorizado. | Alta |
| THR-10 | Denial of Service | Vários pedidos simultâneos para o mesmo quarto vencem a verificação de disponibilidade e criam sobreposição. | SQL local declara intervalos `[)`, exclusão GiST, lock transacional por quarto e validação no momento da escrita. | Confirmar migração remota e executar teste concorrente apenas em PostgreSQL local ou staging aprovado. | Alta |
| THR-11 | Denial of Service | Supabase, Vercel, Cron, SMTP ou Telegram fica indisponível e interrompe reserva, gestão ou notificação. | Pedido é guardado antes do envio; filas/outboxes separam estado oficial e notificação; há timeouts nas integrações. | Verificar retries, estados presos, comportamento de fallback, Cron ativo e procedimentos de operação durante falha. | Média |
| THR-12 | Elevation of Privilege | Um staff chama API/RPC de admin ou envia papel próprio como `admin`. | Código distingue `requireAdmin` e `requireReservationStaff`; Auth usa `app_metadata`; SQL restringe RPCs sensíveis a `service_role` e algumas funções verificam ator. | Rastrear todas as rotas e parâmetros de ator; confirmar `EXECUTE`/RLS remotos e teste com contas staff/admin. | Alta |
| THR-13 | Elevation of Privilege | Compromisso da credencial de servidor permite contornar controles do browser e operar sobre tabelas/API Supabase. | A chave privilegiada é usada no servidor; migrações revogam acessos diretos e deixam operações ao `service_role`. | Verificar escopo real da chave, menor privilégio, rotação, acesso de operadores e se funções SQL validam contexto de ator com consistência. | Alta |
| THR-14 | Elevation of Privilege | Configuração incorreta de `ADMIN_AUTH_BYPASS` cria acesso local de desenvolvimento numa deployment. | `isLocalAdminAuthBypass` exige `NODE_ENV !== production` e hostname loopback; bypass sem ator configurado é somente leitura no código. | Confirmar valores e escopos de ambiente da Vercel sem expor valores; validar o comportamento no deployment. | Média |

## Hipóteses prioritárias para as próximas fases

1. **Integridade e concorrência de reservas:** confrontar código, funções SQL e estado remoto; validar criação, confirmação, cancelamento e reprogramação.
2. **Separação admin/staff:** mapear todas as APIs e confirmar que papel/identidade vêm da sessão autenticada, não do body.
3. **Exposição de dados:** revisar queries e exports de clientes/reservas/pagamentos e comparar grants locais com o projeto Supabase.
4. **Credenciais:** confirmar rotação reportada pelo proprietário e verificar repositório/histórico sem imprimir valores.
5. **Disponibilidade e custo:** avaliar rate limit, cron, outboxes e comportamento perante indisponibilidade, sem tráfego de carga em produção.

## Cobertura e limitações

| Elemento | Estado | Nota |
|---|---|---|
| Spoofing, tampering, repudiation, disclosure, DoS e elevation | PASS | Cenários específicos registados; não equivale a teste de controle |
| Ativos, atores e fronteiras principais | PASS | Derivados do inventário local da Fase 1 |
| Controles remotos de Vercel/Supabase/SMTP | NOT VERIFIED | Sem acesso aos painéis |
| Explorabilidade dos cenários | NOT VERIFIED | Não foram executados testes dinâmicos nesta fase |
| Findings confirmados | Nenhum nesta fase | Cenários THR são hipóteses, a confirmar ou rejeitar nas fases seguintes |

## Resultado

A modelação aponta as fronteiras de maior impacto entre browser, APIs server-side, Supabase privilegiado e serviços externos. As prioridades acima orientam as Fases 3–9; **não constituem classificação final de vulnerabilidade ou prontidão**.
