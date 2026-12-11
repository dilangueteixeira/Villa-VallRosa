# Fase 7 — Resiliência, desempenho e custos

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Avaliar falhas e limites de recursos no desenho serverless, APIs, consultas e integrações. Não fazer testes de carga contra produção.

## Áreas de análise

- Timeout, `maxDuration`, payload e limites de execução Vercel.
- Latência e quantidade de chamadas Supabase por página/operação; índices SQL declarados.
- Rate limits, idempotência, concorrência e comportamento com tráfego automatizado.
- Filas e retries de reservas, pagamentos e emails; duplicados, filas antigas e recuperação após falha.
- Indisponibilidade de Supabase, Telegram, SMTP, Vercel Cron e DNS.
- Cache, SSR dinâmico, imagens/vídeo, bundles e layout shift.
- Cenários de custo: invocações, leitura/escrita, email, storage/transferência e abuso distribuído.

## Cenários de falha

| Dependência/fluxo | Falha | Comportamento esperado | Comportamento observado/evidência | Recuperação | Finding |
|---|---|---|---|---|---|
| Supabase | indisponível/lento | A preencher | A preencher | A preencher | A preencher |
| Telegram/SMTP | timeout ou rejeição | A preencher | A preencher | A preencher | A preencher |
| Cron/outbox | execução ausente ou repetida | A preencher | A preencher | A preencher | A preencher |
| Vercel/limites | timeout ou excesso de invocações | A preencher | A preencher | A preencher | A preencher |

## Limites

- Estimativas financeiras devem mostrar hipóteses e preços de referência atuais.
- Não executar carga, loops de requests ou chamadas pagas sem autorização.
- Não alterar filas ou reservas para simular falhas.
- Ferramentas de perfil local podem ser propostas; execução fica registada na Fase 9.

## Resultado e limitações

**Resumo:** A preencher.  
**Caminhos críticos e limites:** A preencher.  
**Cenários de custo:** A preencher.  
**Findings:** A preencher.
