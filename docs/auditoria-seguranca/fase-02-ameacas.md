# Fase 2 — Modelação de ameaças

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Aplicar STRIDE à arquitetura registada na Fase 1. Priorizar ameaças plausíveis para o fluxo de reservas, o painel e os dados pessoais. Esta fase identifica cenários; não demonstra explorabilidade por si só.

## Ativos a considerar

- Credenciais Supabase, Telegram, SMTP, sessão administrativa e segredo do cron.
- Reservas, disponibilidade por quarto, dados de hóspedes e histórico.
- Configurações e funções administrativas, pagamentos manuais e trilho de auditoria.
- Código, repositório, domínio, deployments, contas Vercel e Supabase.
- Disponibilidade e custos de execução, base de dados, email e chamadas externas.

## Atores e fronteiras

Considerar visitantes anónimos, bots, equipa autenticada, administradores, credenciais comprometidas, Vercel, Supabase, Telegram e SMTP. Usar o diagrama da Fase 1 e validar os fluxos de dados com evidência de código.

## Cenários para avaliar

- Falsificação ou reutilização de sessão administrativa.
- Visitante cria pedidos abusivos ou explora a idempotência e os limites.
- Um utilizador acede ou altera reserva, quarto, cliente ou pagamento de outra pessoa.
- Staff executa operação reservada a admin ou altera o próprio papel.
- Concorrência permite dupla reserva ou estado inconsistente.
- Credencial privilegiada exposta permite leitura ou alteração em massa.
- Chamada não autorizada ao cron drena filas ou aumenta custos.
- Falha de Supabase, SMTP ou Telegram deixa pedido, confirmação ou aviso inconsistente.
- Exposição de dados em logs, emails, exports, mensagens ou respostas de API.

## Registo STRIDE

| ID | STRIDE | Ativo / fronteira | Cenário de abuso | Controlo observado | Evidência | Estado / finding |
|---|---|---|---|---|---|---|
| THR-001 | A preencher | A preencher | A preencher | A preencher | A preencher | A preencher |

## Critérios de saída

- Cobrir as seis categorias STRIDE ou marcar justificadamente como não aplicável.
- Relacionar cada ameaça com ativo, ator, entrada, fronteira e impacto.
- Separar controles existentes no código de controles que dependem de configuração externa.
- Elevar cenários plausíveis para as fases técnicas seguintes; não declarar vulnerabilidade sem evidência.
- Registar hipóteses, incerteza e cenários dependentes de produção como `NOT VERIFIED`.

## Resultado e limitações

**Resumo:** A preencher.  
**Ameaças prioritárias:** A preencher.  
**Áreas não verificadas:** A preencher.  
**Findings criados:** A preencher.
