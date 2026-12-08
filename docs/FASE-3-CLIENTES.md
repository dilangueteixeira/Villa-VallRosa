# Fase 3 — Clientes

## O que foi preparado

- `public.customers` mantém os contactos atuais de cada cliente. O telefone é normalizado para dígitos para agrupar reservas com o mesmo número.
- Cada reserva recebe `customer_id` ao ser criada. As reservas existentes são associadas durante a migração quando o telefone pode ser normalizado.
- `guest_name`, `guest_email` e `guest_phone` continuam na reserva como cópia dos dados fornecidos naquele pedido. Editar a ficha atual do cliente não altera estes dados históricos.
- A nova área **Clientes** no painel permite pesquisar por nome, email ou telefone, abrir uma ficha, editar os contactos atuais e consultar o histórico paginado de reservas.
- A listagem e o histórico são servidos apenas por rotas de servidor que exigem administrador. A tabela não concede acesso direto a `anon` ou `authenticated`; as rotas usam a chave de serviço apenas no servidor.
- As alterações de contacto e os nomes dos campos alterados ficam no histórico de atividades. O valor dos contactos não é duplicado no evento de auditoria.

## Aplicar a migração

A migração está em `supabase/migrations/20261207204324_customer_records.sql` e **ainda não foi aplicada** à base de dados.

1. Abra um terminal na pasta do repositório e confirme o projeto Villa ValRosa com `supabase projects list`.
2. Confira as migrações pendentes com `supabase migration list`. Se o repositório ainda não estiver ligado ao projeto certo, faça primeiro `supabase link --project-ref <ref-do-projeto>`.
3. Só depois de confirmar o identificador do projeto, aplique as migrações pendentes com `supabase db push`.
4. Reabra o painel, entre como administrador e consulte **Operações → Clientes**.

Não coloque passwords, chaves de serviço ou tokens em comandos guardados no Git. A cópia de segurança prevista na Fase 1 continua adiada conforme decidido; antes de aplicar esta migração num ambiente com dados importantes, confirme que existe uma cópia recuperável.

## Agrupamento de clientes

O sistema agrupa pelo telefone sem espaços, sinais ou outros caracteres, desde que sobrem pelo menos quatro dígitos. Telefones diferentes continuam em fichas distintas. Se uma reserva antiga não tiver um telefone que possa ser normalizado, recebe uma ficha individual para não desaparecer da área de clientes; não é agrupada automaticamente com outra pessoa. A equipa pode corrigir o contacto atual na ficha, sem modificar os dados históricos das reservas.
