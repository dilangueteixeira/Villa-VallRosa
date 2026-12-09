# Fase 5 — Conversas e contactos

**Estado:** implementação concluída e migração aplicada ao Supabase em 2026-12-08.

## O que fica registado

- `contact_logs` guarda canal (telefone, WhatsApp, email, presencial ou outro), direção (recebido, efetuado ou nota interna), assunto opcional, nota operacional, data/hora do contacto e quem o registou.
- Cada registo liga-se obrigatoriamente a um cliente ou a uma reserva. Quando é ligado a uma reserva, o servidor associa também o cliente dessa reserva.
- O histórico é append-only para a aplicação: não existe edição nem eliminação. Para corrigir ou complementar, acrescenta-se uma nova nota contextualizada.
- A nota fica no registo de contacto, mas o histórico administrativo guarda apenas canal, direção e identificadores, não uma cópia do texto.
- A secção **Conversas e contactos** permite pesquisar o histórico e registar contactos. Cada registo mostra o cliente ou a reserva a que pertence.
- Administradores podem associar o registo diretamente a um cliente ou a uma reserva. Operações pode associá-lo a uma reserva, respeitando as permissões existentes.

## WhatsApp

O campo **WhatsApp** identifica o canal de um contacto que a equipa registou manualmente. Esta fase não liga a WhatsApp Business, não envia mensagens e não captura conversas automaticamente. Uma integração futura deve ser aprovada e desenhada separadamente.

## Acesso e dados

- A tabela tem RLS ativa, sem acesso para `anon` ou `authenticated`. As rotas de servidor exigem uma sessão de equipa e chamam uma função RPC validada.
- As ações são registadas em `admin_audit_log`. A tabela não concede privilégios de atualização ou eliminação à chave de serviço.
- Triggers no banco rejeitam `UPDATE`, `DELETE` e `TRUNCATE`, mesmo que um privilégio mais amplo volte a ser concedido ao papel de serviço.
- A interface avisa para não copiar palavras-passe, dados de cartões ou credenciais para as notas.
- Os registos da semana podem ser descarregados em CSV e aparecem no relatório imprimível/PDF da Fase 2, com base na data e hora do contacto.

## Migração

As migrações estão em `supabase/migrations/20261208110000_contact_logs.sql` e `supabase/migrations/20261208123000_contact_logs_immutable.sql`. Cada ensaio `supabase db push --linked --dry-run` mostrou apenas a migração pendente da fase. Ambas foram aplicadas com `supabase db push --linked`. Confirmei as duas versões, a tabela `public.contact_logs`, a função `public.admin_create_contact_log`, RLS ativa, ausência de leitura por `anon`/`authenticated` e os privilégios de escrita do servidor. Também confirmei os dois triggers de proteção e que o papel de serviço não tem permissões de atualização ou eliminação.
