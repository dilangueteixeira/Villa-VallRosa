# Fase 1 — Arquitetura e superfície de ataque

**Estado:** Concluída — inspeção local somente de leitura  
**Data:** 11-12-2026  
**Branch e commit:** `main`, `315dfeb8`  
**Árvore de trabalho observada:** limpa  
**Testes, build ou chamadas externas:** não executados

## Resumo

O repositório contém uma aplicação full-stack Next.js, com páginas localizadas, API server-side, painel administrativo, migrações PostgreSQL para Supabase e integrações serverless. O estado local do código foi mapeado. O estado efetivo de produção continua por verificar.

## Stack e alojamento descritos pelo repositório

- Next.js 16.4.6 App Router, React 19.3.1, TypeScript 5 e Tailwind CSS 4.
- Nodemailer 10.6.5 para envio SMTP.
- Deploy configurado para Vercel; `vercel.json` declara `/api/notifications/dispatch` às 09:00 diariamente.
- Dados e autenticação integrados por REST/RPC do Supabase. O repositório não inclui `@supabase/supabase-js`.
- 26 ficheiros SQL em `supabase/migrations`. Não foram encontrados `supabase/config.toml` ou `supabase/seed.sql`.

## Componentes e superfície observada

| Componente | Evidência local | Responsabilidade |
|---|---|---|
| Páginas públicas | `src/app/[locale]/**` | Home, resort, piscina, bar, restaurante, cardápio, quartos, reservas e contactos; português e inglês |
| Painel | `src/app/admin/**` | Reservas, calendário, quartos, clientes, pagamentos, equipa, auditoria, exportações, cardápio e configurações |
| APIs públicas | `src/app/api/availability`, `calendar`, `bookings` | Pesquisa, calendário e submissão de pedidos de reserva |
| APIs administrativas | `src/app/api/admin/**` | Sessão, operações, configuração, dados e relatórios administrativos |
| Despacho de notificações | `src/app/api/notifications/dispatch` | Endpoint agendado, protegido por `CRON_SECRET` no código |
| Bibliotecas de servidor | `src/lib/**` | Supabase REST/RPC, sessão, autorização, validação, limites, email e Telegram |
| Recursos estáticos | `public/**` | Fotografias, vídeo, logótipo, favicon e ilustrações |
| Regras HTTP | `src/proxy.ts`, `next.config.ts` | CSP nonce, cabeçalhos, origens de desenvolvimento e redirecionamento `/` → `/pt` |

O layout público declara renderização dinâmica. O painel também é dinâmico. A presença de `generateStaticParams` para idiomas não torna o site exclusivamente estático.

## Diagrama de arquitetura e limites de confiança

```mermaid
flowchart LR
  Visitor[Visitante no browser] --> Vercel[Next.js na Vercel]
  Admin[Admin ou staff] --> Vercel
  Vercel --> Supabase[Supabase Auth, PostgREST, RPC e PostgreSQL]
  Vercel --> Telegram[Telegram Bot API]
  Vercel --> SMTP[Servidor SMTP]
  Cron[Vercel Cron diário] --> Dispatch[API de despacho]
  Dispatch --> Vercel
  Visitor -. ligações .-> External[WhatsApp, redes sociais e mapa]
```

- O browser chama páginas e APIs do Next.js; as operações de dados principais são feitas pelo servidor.
- Supabase Auth valida a identidade; o código consulta o papel administrativo em `app_metadata`.
- O servidor usa uma credencial privilegiada nas operações de banco e uma chave publicável/anon em alguns fluxos de leitura e autenticação.
- Os avisos são persistidos em outboxes Supabase e enviados pelo servidor a Telegram ou SMTP.
- A disponibilidade e as reservas usam funções RPC SQL, além de tabelas PostgreSQL.

## Dados identificados nas migrações

16 tabelas de aplicação: `rooms`, `stay_modes`, `reservations`, `room_blocks`, `reservation_audit`, `notification_outbox`, `api_rate_limits`, `admin_audit_log`, `customers`, `payment_methods`, `payments`, `payment_notification_outbox`, `contact_logs`, `reservation_email_outbox`, `resort_settings` e `menu_catalog`.

Dados pessoais e operacionais previstos: nome, telefone, email, notas do pedido, histórico de reservas, contactos, pagamentos registados e auditoria de ações. O esquema não indica armazenamento de números de cartão. O fluxo de pagamentos identificado é manual.

As migrações locais criam seis quartos iniciais, com os dois primeiros reserváveis e os restantes em preparação; os valores operacionais atuais na base remota não foram consultados.

## Integrações e variáveis nomeadas no código

- Supabase: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` ou compatibilidade `SUPABASE_ANON_KEY`; credencial de servidor `SUPABASE_SECRET_KEY` ou compatibilidade `SUPABASE_SERVICE_ROLE_KEY`.
- Telegram: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `APP_BASE_URL`.
- Cron: `CRON_SECRET`.
- Email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.
- Outros: `ADMIN_AUTH_BYPASS`, `ADMIN_AUTH_BYPASS_USER_ID`, `NEXT_PUBLIC_SITE_URL`, `NODE_ENV`.

`.env.local` está ignorado pelo Git e não foi lido. `.env.example` está versionado como modelo. `NEXT_PUBLIC_SITE_URL` é usado no código e não aparece na lista de variáveis do exemplo observado. O código mantém também nomes antigos de variáveis Supabase como fallback.

## Documentação e divergências observadas

- `docs/SECURITY-AUDIT.md`, com data de 13-11-2026, é um relatório anterior. Afirma que não havia metadados Git e cita nomes de migração que não correspondem à árvore atual; não é evidência do estado atual.
- `docs/ESPECIFICACAO.md` e `docs/RESERVAS-DEPLOY.md` descrevem regras comerciais e operações, mas não confirmam o estado do Supabase remoto.
- O estado de produção e a aplicação de cada migração permanecem por confirmar.

## Limitações e cobertura

| Controlo da Fase 1 | Estado | Evidência / limite |
|---|---|---|
| Stack e dependências diretas | PASS | `package.json` e lockfile |
| Páginas, APIs, bibliotecas e recursos | PASS | Inventário de `src`, `public` e `scripts` |
| Integrações e nomes de variáveis | PASS | Referências do código; nenhum valor secreto foi lido |
| Migrações e entidades declaradas | PASS | SQL local; não confirma esquema remoto |
| Deployment Vercel ativo, plano, domínio e env vars | NOT VERIFIED | Sem consulta ao painel Vercel |
| Migrações aplicadas, RLS/grants remotos e utilizadores Auth | NOT VERIFIED | Sem consulta ao projeto Supabase |
| Rotação das credenciais previamente partilhadas | NOT VERIFIED | A execução depende do proprietário e dos painéis |
| Tráfego ou comportamento do deployment publicado | NOT VERIFIED | Nenhum teste externo foi feito |

## Resultado

Fase 1 concluída para a cópia local identificada. A Fase 2 deve modelar ameaças a partir destes ativos e limites, conservando as lacunas de produção como não verificadas.
