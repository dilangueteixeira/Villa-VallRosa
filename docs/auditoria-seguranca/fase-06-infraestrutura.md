# Fase 6 — Infraestrutura e fornecedores

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Inspecionar configurações versionadas e registar uma checklist manual para Vercel, Supabase, GitHub, DNS e fornecedores. Não alterar configurações nem credenciais.

## Evidência local

- `vercel.json`, `next.config.ts`, `src/proxy.ts`, `.gitignore`, workflows e scripts.
- Branch/deployment settings descritas no repositório, quando existirem.
- Cron, runtime, timeout, headers, CSP, redirect e origens permitidas.
- Mapeamento de provedores: Vercel, Supabase, Telegram, SMTP, WhatsApp, redes sociais e mapa.

## Checklist manual de painéis

| Fornecedor | Controlo | Evidência necessária (sem segredo) | Estado | Ação sugerida |
|---|---|---|---|---|
| Vercel | Projeto, plano, proteção Preview, deploy branch, logs e Cron ativo | Captura redigida ou confirmação do proprietário | NOT VERIFIED | A preencher |
| Vercel | Variáveis por ambiente e escopo; nenhuma chave privilegiada exposta ao browser | Nomes e escopos; ocultar valores | NOT VERIFIED | A preencher |
| Supabase | MFA dos operadores, utilizadores privilegiados e política Auth | Confirmação do painel | NOT VERIFIED | A preencher |
| Supabase | RLS, grants, migrações aplicadas, backups e região | Confirmação do painel | NOT VERIFIED | A preencher |
| GitHub | Privacidade do repo, branch protection, secrets e permissões | Confirmação do painel | NOT VERIFIED | A preencher |
| DNS/domínio | Registros, TLS, renovação, ownership e email | Resultado não sensível | NOT VERIFIED | A preencher |
| SMTP/Telegram | Acesso, rotação e canal de entrega | Estado sem tokens | NOT VERIFIED | A preencher |

## Critérios de saída

- Distinguir configuração declarada no código de configuração efetiva do fornecedor.
- Identificar dependências externas, limites de plano e superfícies de administração.
- Não pedir ao utilizador que cole tokens, screenshots com valores ou ficheiros `.env`.
- Documentar itens que exigem acesso ou confirmação manual.

## Resultado e limitações

**Resumo:** A preencher.  
**Configuração local confirmada:** A preencher.  
**Painéis verificados:** A preencher.  
**Limitações e findings:** A preencher.
