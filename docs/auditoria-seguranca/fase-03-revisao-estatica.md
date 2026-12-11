# Fase 3 — Revisão estática do código

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Rever fluxos de dados e execução no código sem o alterar. Procurar causas raiz de vulnerabilidades e falhas de lógica, relacionando entradas externas com saídas, banco de dados e serviços.

## Cobertura

- Entradas: formulários, query strings, headers, cookies, JSON, IDs, exports e dados recebidos de serviços.
- Saídas: HTML, mensagens de erro, logs, Telegram, email e relatórios descarregáveis.
- SQL/RPC e PostgREST, autorização por objeto e por função, caching e respostas privadas.
- XSS/HTML injection, redirects, SSRF, path traversal, injection, CSV injection, CSRF/CORS e tratamento de erros.
- Client Components, Server Components, handlers de API, proxy, headers e uso de dependências em servidor/navegador.
- Proteção de formulários e uploads; confirmar ausência se não existir fluxo aplicável.

## Locais prioritários

`src/app/api/**`, `src/lib/**`, `src/proxy.ts`, `next.config.ts`, componentes `src/components/booking/**`, páginas administrativas `src/app/admin/**`, exports e dados localizados.

## Checklist por fluxo

| Fluxo / ID | Entrada e origem | Validação | Autorização | Operação/consulta | Saída/erro/log | Evidência | Estado / finding |
|---|---|---|---|---|---|---|---|
| A preencher | A preencher | A preencher | A preencher | A preencher | A preencher | A preencher | A preencher |

## Critérios de saída

- Mapear entradas e fluxos críticos até ao armazenamento ou saída.
- Registar controles por arquivo e endpoint, sem inferir proteção pela UI.
- Confirmar quais rotas são públicas, autenticadas ou administrativas.
- Marcar os recursos inexistentes como `NOT APPLICABLE`, com evidência da pesquisa.
- Preparar sugestões e testes de validação sem implementar correções.

## Resultado e limitações

**Resumo:** A preencher.  
**Arquivos analisados:** A preencher.  
**Findings:** A preencher.  
**Limitações:** A preencher.
