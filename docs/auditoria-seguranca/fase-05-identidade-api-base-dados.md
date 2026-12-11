# Fase 5 — Identidade, APIs e base de dados

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Auditar autenticação, sessões, autorização e isolamento de dados em código e SQL local. Comparar a intenção das migrações com a configuração remota apenas se houver acesso autorizado; sem esse acesso, marcar como `NOT VERIFIED`.

## Áreas de revisão

- Login, ativação, recuperação, alteração de password, logout, expiração e revogação de sessão.
- Cookies, tokens, CSRF, same-origin, MFA e políticas da conta administrativa.
- Papéis `admin`/`staff`, fonte dos claims, menor privilégio e matriz de operações.
- Cada API: método, autenticação, autorização, validação, rate limit, body size e caching.
- IDOR/BOLA/BFLA/BOPLA, mass assignment e acesso a campos sensíveis.
- RLS, grants, funções RPC, `SECURITY DEFINER/INVOKER`, `search_path`, triggers, locks e constraints.
- Dados de clientes, snapshots de reservas, pagamentos, auditoria e filas.
- Reserva concorrente, bloqueios, períodos `[)`, hold e transições de estado.

## Matriz de autorização

| Recurso/operação | Visitante | Staff | Admin | Papel validado onde? | Evidência/estado |
|---|---|---|---|---|---|
| Criar pedido público | A preencher | A preencher | A preencher | A preencher | A preencher |
| Consultar reservas | A preencher | A preencher | A preencher | A preencher | A preencher |
| Alterar estado/cancelar | A preencher | A preencher | A preencher | A preencher | A preencher |
| Gerir utilizadores/configuração | A preencher | A preencher | A preencher | A preencher | A preencher |
| Consultar/exportar dados | A preencher | A preencher | A preencher | A preencher | A preencher |

## Registo de endpoints e objetos

| Endpoint/RPC/tabela | Método/ação | Identidade | Autorização por objeto/função | RLS/grant | Validação/estado |
|---|---|---|---|---|---|
| A preencher | A preencher | A preencher | A preencher | A preencher | A preencher |

## Limites

- Não alterar contas, roles, sessões ou tabelas reais.
- Testes de autorização com identidades reais só em ambiente autorizado e controlado.
- Não executar migrações nesta fase.
- SQL local não prova que o schema, RLS ou grants remoto correspondam ao repositório.

## Resultado e limitações

**Resumo:** A preencher.  
**Matriz completa:** A preencher.  
**RLS/grants remotos:** `NOT VERIFIED` até consulta autorizada.  
**Findings:** A preencher.
