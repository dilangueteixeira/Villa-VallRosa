# Correções dos findings de segurança

**Atualizado:** 15-12-2026
**Repositório/branch:** `Villa-VallRosa`, `main`
**Commit base:** `577b26b4`
**Estado:** alterações locais ainda não commitadas; nenhuma alteração feita na Vercel ou no Supabase remoto.

Este registo acompanha SEC-001–SEC-011 dos relatórios das Fases 3–5. “Corrigido localmente” significa que a alteração está no código desta cópia; não significa que foi publicada ou validada contra serviços remotos. Não foram executados testes nem builds nesta ronda.

## Estado por finding

| ID | Alteração/ação | Estado atual |
|---|---|---|
| SEC-001 | Chamadas administrativas PostgREST e Auth Admin passam pelo helper comum de headers, que envia `sb_secret_` só em `apikey` e mantém `Authorization` para a chave JWT legada. | Corrigido localmente; publicação e funcionamento com a chave do deployment por confirmar. |
| SEC-002 | As rotas POST e PATCH da equipa partilham uma trava de banco antes de convidar, contar admins ou atualizar metadados; conservam a trava por 120 segundos se o resultado de uma chamada Auth ficar ambíguo. | Código e migration preparados. **Aplicar a migration `20261215140000_remediacao_seguranca.sql` no Supabase antes de publicar o código.** Sem a migration, as alterações da equipa falham fechadas com mensagem explicativa. |
| SEC-003 | `supabaseRpc` e `supabaseRest` passam a ter deadline padrão de 10 segundos; `SUPABASE_REQUEST_TIMEOUT_MS` aceita valores entre 1 e 30 segundos. | Corrigido localmente; não há repetição automática de escritas. |
| SEC-004 | Encontrado um ref local antigo com formatos de credenciais em blobs Git. | **Pendente do responsável:** rodar/revogar credencial privilegiada Supabase, token Telegram e sessão JWT potencialmente exposta; confirmar estado no GitHub. Não reescrever histórico nem apagar ref nesta alteração. |
| SEC-005 | Override de `cross-spawn` atualizado para `^7.1.1`. | Corrigido no manifesto e lockfile; `npm audit --package-lock-only` reportou zero vulnerabilidades após a mudança. |
| SEC-006 | Override de `minimatch` atualizado para `^11.0.10`. | Corrigido no manifesto e lockfile; `npm audit --package-lock-only` reportou zero vulnerabilidades após a mudança. |
| SEC-007 | `node_modules` removido do índice Git; a pasta física foi mantida e continua ignorada por `.gitignore`. | Corrigido localmente. As remoções de 11.754 ficheiros estão staged para o próximo commit; o histórico antigo continua intacto. |
| SEC-008 | O código de login ainda não oferece o passo de inscrição/verificação TOTP nem exige AAL2. | **Pendente:** o estado MFA das contas admin é desconhecido. Confirmar no Supabase e implementar um fluxo completo de inscrição, desafio e verificação antes de exigir AAL2. Não foi ativada uma exigência que poderia bloquear as contas existentes. |
| SEC-009 | `GET /api/admin/session` aceita `admin` e `staff` através de `requireReservationStaff`. | Corrigido localmente; fluxo com conta staff por confirmar em staging. |
| SEC-010 | `POST /api/admin/activate` aplica limite persistente de 10 pedidos por IP em 15 minutos antes de consultar Auth. | Corrigido localmente; a rota depende da infraestrutura de rate limit já configurada no Supabase. |
| SEC-011 | Migration revoga `UPDATE`, `DELETE` e `TRUNCATE` de `service_role` nas tabelas de auditoria administrativa e de reservas. | Migration preparada, não aplicada. Confirmar no Supabase depois da aplicação e manter histórico append-only. |

## Dependências

Foram executados `npm audit --package-lock-only --json` e `npm audit --package-lock-only --omit=dev --json` após a atualização. Ambos reportaram **0 vulnerabilidades**. O lockfile foi atualizado sem executar scripts de instalação.

## Migration para aplicar

`supabase/migrations/20261215140000_remediacao_seguranca.sql` cria a trava transacional com lease e reduz os privilégios de mutação dos históricos. É uma alteração aditiva e não apaga reservas nem outros dados. A migration deve ser aplicada antes de publicar a alteração da rota de equipa; não foi executada remotamente.

## Ações fora do repositório

1. Rodar segredos encontrados na conversa/histórico e atualizar as variáveis autorizadas na Vercel; confirmar sessões associadas ao JWT antigo.
2. Confirmar se o ref de backup com segredos foi enviado ao GitHub ou partilhado com outra pessoa. Só depois de rodar credenciais avaliar limpeza de histórico; essa operação não foi feita.
3. Confirmar disponibilidade de MFA nas contas de equipa e preparar o novo fluxo sem retirar o acesso aos administradores atuais.
4. Aplicar a migration em Supabase, publicar a branch de correção em staging e validar funções de equipa/auditoria antes de produção.

## Verificações feitas e por fazer

- **Feita:** `npm audit --package-lock-only --json` após atualizar os overrides; resultado zero vulnerabilidades.
- **Feita:** inspeção estática do diff, migration e usos dos helpers; `git diff --check` terminou sem erros de formatação. A migration e este documento são novos e ainda não estão adicionados ao índice Git.
- **Por fazer:** typecheck/build, testes de unidade, teste concorrente com admins sintéticos, verificação do staff após reload, teste de headers com a chave real em staging e confirmação da migration remota.
- **Não feito:** requests a produção, alteração de conta, rotação de chaves, deploy, push, rewrite de histórico ou testes com dados reais.
