# Auditoria de segurança — Villa Val Rosa

**Data:** 13 de novembro de 2026  
**Estado:** **NOT READY FOR LAUNCH**

## Resumo executivo

Foram encontrados riscos reais em credenciais previamente partilhadas, armazenamento da sessão administrativa no JavaScript, ausência de controlo de frequência persistente e falta de proteção contra repetição de pedidos. O código foi endurecido: a sessão passou para um cookie `HttpOnly`, as permissões passaram a ser verificadas no servidor, os pedidos têm limites de tamanho e validação, e foram acrescentadas limitações distribuídas e chaves de idempotência apoiadas pelo PostgreSQL.

As alterações de base de dados ainda não foram aplicadas nem verificadas num Supabase local ou de staging. O novo fluxo de reservas falha de forma fechada até a migração ser aplicada. As credenciais partilhadas na conversa e a password administrativa fraca precisam de ser substituídas antes da publicação. As políticas RLS foram revistas nas migrações do repositório, mas não foram confirmadas no projeto Supabase ativo.

## Registo de riscos

| Severidade | Ficheiro / objeto afetado | Risco e cenário de exploração | Mitigação implementada / estado | Verificação | Risco restante |
|---|---|---|---|---|---|
| **Alto** | Credenciais de ambiente Supabase/Telegram; `.env.local`, `.env.example`, `.gitignore` | Credenciais privilegiadas e token Telegram foram partilhados fora do repositório. Quem os obtenha pode usar os privilégios associados. | Não foram rodadas. Rodar as chaves privilegiadas Supabase e o token do bot, atualizar Vercel/ambientes locais e revogar os antigos. `.env.example` contém placeholders; `.gitignore` exclui `.env*`. | Pesquisa de padrões de segredo no código e configuração; não foi possível examinar histórico Git porque não existe metadado `.git` nesta pasta. | Credenciais antigas continuam válidas até serem revogadas; o histórico Git externo não foi verificado. |
| **Alto** | Conta Supabase Auth do administrador; `src/app/api/admin/login/route.ts`, `src/lib/admin-auth.ts` | A password curta previamente configurada facilita ataques de adivinhação e tomada de conta. | Validação de sessão no servidor e limitação de login por IP. A conta não foi alterada; definir uma frase-passe longa, ativar MFA e política forte no Supabase. | Fluxo contra Supabase remoto e MFA não testados. | A postura depende das configurações Auth e da alteração manual da password/MFA. |
| **Alto** | `src/lib/request-security.ts`, `src/lib/ephemeral-rate-limit.mjs`, rotas `src/app/api/**`, tabela/função de rate limit e `create_booking_request` na migração nova | Repetições ou bots podem gerar pedidos duplicados e sobrecarregar o serviço. | Limites por IP persistidos atomicamente no PostgreSQL e chave de idempotência por pedido. Apenas em desenvolvimento local, quando a RPC não está disponível, usa-se limite efémero em memória; produção continua a falhar fechado. | Teste unitário do limite local; a lógica PostgreSQL não foi executada. | Rate limiting distribuído só fica ativo após aplicar a migração; limite em memória não se aplica a produção. Vários IPs podem contornar limites por IP. |
| **Alto** | `supabase/migrations/20261022151442_quartos_disponibilidade_telegram.sql`, migrações de operação/reserva e `20261113090000_security_rate_limits.sql` | Pedidos simultâneos, confirmações ou reprogramações podem competir pelo mesmo quarto e período. | Intervalos `[)`, advisory locks por quarto, exclusão GiST, validação atómica do estado e ordem de locks consistente na nova migração. | Revisão estática do SQL; não há PostgreSQL/Docker local e os cenários concorrentes/replay não foram executados. | A alteração SQL e as garantias finais precisam de validação em staging antes da produção. |
| **Alto** | `src/lib/admin-auth.ts`, `src/app/api/admin/login/route.ts`, `logout/route.ts`, `session/route.ts`, `src/app/admin/page.tsx` | Token acessível ao JavaScript poderia ser extraído por XSS ou reutilizado em outro cliente. | Sessão em cookie `HttpOnly`, `Secure` em produção, `SameSite=Strict`, escopo `/api`; cada operação valida sessão Supabase no servidor e logout revoga-a. | Testes de cookie passaram; cinco endpoints admin retornaram `401` sem sessão em servidor local. Login real e revogação remota não testados. | Um XSS pode executar operações enquanto a vítima está autenticada; CSP apenas reduz impacto. |
| **Alto** | `src/lib/reservation-permissions.mjs`, `src/app/api/admin/**`, funções SQL administrativas na migração nova | Staff ou cliente pode forjar pedidos diretos para alterar quartos, cancelar reserva confirmada ou elevar o próprio papel. | RBAC `admin`/`staff` usa `app_metadata` verificado no servidor; a API e a função SQL fazem verificações de papel/estado; UI oculta ações sem autorização. | Teste unitário de permissão passou e rotas protegidas devolveram `401`; não foi possível testar chamadas com identidades reais nem aplicar a verificação SQL. | A migração é necessária no banco; a atribuição de `staff` continua manual e não há gestão de equipa no painel. |
| **Médio** | `src/lib/request-guards.mjs`, `src/app/api/bookings/route.ts`, `availability`, `calendar` e rotas `src/app/api/admin/**` | JSON malformado/grande, datas/IDs adulterados ou pedidos cross-site podem explorar confiança e consumir recursos. | Leitura limitada do corpo, validação de UUID/datas/campos, verificação de `Origin` em escritas administrativas e respostas de erro genéricas. | Sete testes unitários passaram, incluindo corpo, datas, origem e redaction; sem fuzzing nem teste de carga. | Sem CAPTCHA; automação distribuída permanece possível. |
| **Médio** | `src/proxy.ts`, `next.config.ts`, layouts `src/app/[locale]/layout.tsx` e `src/app/admin/layout.tsx` | Sem CSP/cabeçalhos, um XSS teria mais capacidade de executar scripts ou a página poderia ser embutida. | CSP por nonce com `frame-ancestors 'none'`, HSTS em produção, `nosniff`, `Referrer-Policy`, `X-Frame-Options` e `Permissions-Policy`. | `/pt` serviu HTML com 11 nonces alinhados à CSP; `nosniff` e `DENY` observados. | SSR dinâmico aumenta invocações/latência Vercel; monitorizar após deployment. |
| **Médio** | `package.json`, `package-lock.json` | React 19.3.0 estava no intervalo de um aviso crítico de RCE em React Server Components. | React/React DOM atualizados para 19.3.1; Next.js está em 16.4.6; `npm audit` não reporta vulnerabilidades. | `npm audit --audit-level=moderate` passou; advisory oficial React indica correção em 19.3.1. | Repetir advisories e auditoria de dependências antes de publicar. |
| **Médio** | `src/lib/telegram.ts`, rota `src/app/api/notifications/dispatch/route.ts`, tabela `notification_outbox` | Uma falha após o Telegram aceitar `sendMessage` mas antes do registo local pode reenviar a mensagem. | Outbox server-side e tentativas separadas do estado da reserva; mensagem limitada a dados operacionais; erros/logs usam tags seguras. | Revisão estática; não foi enviada mensagem real ao grupo nem simulada falha de rede. | API Telegram não oferece idempotência de envio; entrega “pelo menos uma vez”. |
| **Médio** | Migrações RLS/grants Supabase; tabelas `rooms`, `stay_modes`, `reservations`, `room_blocks`, auditoria e outbox | Projeto remoto pode ter RLS, grants ou Storage diferentes do código; dados de clientes poderiam ficar expostos. | Revisão estática das migrações locais: RLS nas tabelas expostas, leitura pública limitada a quartos publicados/modalidades ativas e operações privilegiadas concedidas a `service_role`. | Supabase remoto não consultado; policies/grants/Storage não verificados em staging. | Confirmar o estado remoto e as policies de Storage (se vier a ser ativado) antes da publicação. |

### Itens não aplicáveis ao código encontrado

- Não foram encontrados endpoints de upload nem utilização de Supabase Storage no projeto. Assim, não existem uploads para validar por assinatura ou política; as fotografias dos quartos são URLs HTTPS definidas no painel.
- Não foi encontrado fluxo de pagamentos. O painel continua a indicar pagamentos como não configurados.
- Não foram encontrados `dangerouslySetInnerHTML` nem Server Actions.
- Não foi encontrado um repositório Git nesta pasta; não foi possível verificar o histórico de commits. O `.gitignore` exclui `.env*` e mantém apenas `.env.example`, que contém valores de exemplo.

## Alterações implementadas

- Sessão administrativa verificada no servidor, cookie HttpOnly, verificação de sessão, logout com revogação e respostas privadas sem cache.
- RBAC `admin`/`staff` no login, endpoints, painel e função SQL; equipa não cancela reservas confirmadas nem acede a operações administrativas.
- Limites distribuídos em tabela/RPC Supabase para login, pesquisa, calendário, pedidos públicos e mutações administrativas.
- Leitura limitada de corpos JSON, validação estrita, proteção de origem nas mutações administrativas e mensagens de erro que não revelam exceções.
- Idempotência da criação de reservas, locks transacionais e correção da ordem de locks para criação, confirmação, cancelamento e reprogramação.
- CSP com nonce em `src/proxy.ts`, cabeçalhos em `next.config.ts` e renderização dinâmica em layouts públicos e de administração.
- React atualizado para 19.3.1; `eslint-config-next` alinhado com Next 16.4.6; override limitado de `minimatch` para 11.0.8. `npm audit` reporta zero vulnerabilidades.
- Testes automatizados de validação, limite de corpo, origem, cookie, redaction de erros, permissões de equipa e limite efémero local.

Ficheiros centrais: `src/proxy.ts`, `src/lib/request-security.ts`, `src/lib/ephemeral-rate-limit.mjs`, `src/lib/request-guards.mjs`, `src/lib/admin-auth.ts`, `src/lib/reservation-permissions.mjs`, rotas `src/app/api/**`, painel `src/app/admin/page.tsx`, fluxos em `src/components/booking/**`, `next.config.ts`, `package.json`, `package-lock.json`, `supabase/migrations/20261113090000_security_rate_limits.sql` e `tests/security/request-guards.test.mjs`.

## Resultados de verificação

- **Passou:** `npm test` — 8 testes locais de segurança.
- **Passou:** `npx tsc --noEmit --incremental false`.
- **Passou:** `npm run build`.
- **Passou:** `npm audit --audit-level=moderate` — zero vulnerabilidades reportadas.
- **Passou:** ESLint nas rotas API e módulos server-side alterados.
- **Não passou:** `npm run lint` global. O ESLint reporta oito erros existentes da regra `react-hooks/set-state-in-effect` nos efeitos do painel, calendário e lightbox, além de dois avisos de imports/variáveis não usados. Não alterei esses fluxos visuais como parte da auditoria.
- **Não executado:** testes SQL de concorrência, replay e RLS. Não havia PostgreSQL/Docker local configurado; não foi feita nenhuma chamada de escrita nem migração no Supabase remoto.
- **Verificação HTTP local:** `/pt` respondeu `200`; os 11 scripts servidos tinham o mesmo nonce indicado pela CSP. `X-Content-Type-Options: nosniff` e `X-Frame-Options: DENY` foram observados. Os endpoints administrativos de reservas, quartos, resumo, auditoria e bloqueios responderam `401` sem sessão. Após a correção do fallback local, um pedido de login sem credenciais chegou à validação normal e respondeu `401`, sem o `503` do limitador em falta.

## Plano seguro antes do lançamento

1. Rodar a migração em staging e validar login, pedidos, idempotência, concorrência, papéis e cancelamentos. Esta migração acrescenta a tabela de rate limit, uma coluna nullable e novas funções, mas revoga as assinaturas antigas de criação/alteração; a versão antiga da aplicação deixará de executar essas operações. Coordenar a migração com a publicação do novo código.
2. Confirmar no Supabase ativo que RLS e grants correspondem às migrações; confirmar que somente operadores confiáveis podem definir `app_metadata.role`.
3. Rodar testes simultâneos para o mesmo quarto e período, e repetir o mesmo pedido com a mesma chave.
4. Rodar a rotação das chaves Supabase privilegiadas e do token Telegram expostos; atualizar os ambientes Vercel/local e revogar os anteriores.
5. Alterar a password administrativa curta, ativar MFA e definir uma política de password forte no Supabase Auth.
6. Rever o uso de funções e latência no plano Vercel após ativar SSR dinâmico.

## Avaliação final

**NOT READY FOR LAUNCH.** A implementação de código está validada por build e testes unitários, mas a migração não foi aplicada/testada, as credenciais partilhadas ainda precisam de rotação e o RLS remoto e a password/MFA administrativa carecem de verificação.

Referências oficiais: [aviso de segurança do React](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3), [avisos do Next.js](https://github.com/vercel/next.js/security/advisories), [CSP no Next.js](https://nextjs.org/docs/app/guides/content-security-policy) e [cabeçalhos de pedido Vercel](https://vercel.com/docs/headers/request-headers).
