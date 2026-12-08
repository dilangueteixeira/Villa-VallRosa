# Fase 4 — Pagamentos

**Estado:** implementação concluída e migração aplicada ao Supabase em 2026-12-08.

## Registo e controlo

- A secção **Operações → Pagamentos** permite associar um pagamento a uma reserva, guardar o valor em Kz, um método configurável e uma referência operacional opcional.
- Os métodos podem ser criados, desativados e reativados no painel. A lista começa vazia para não presumir os meios de pagamento usados pelo resort.
- Um pagamento começa como **Registado**. Um administrador pode marcá-lo **Verificado** ou anulá-lo indicando o motivo. A autoria, o estado e as datas ficam guardados no registo e no histórico administrativo.
- A referência não aceita sequências que pareçam números completos de cartão. O sistema não tem campos para números de cartão, PINs, palavras-passe ou credenciais bancárias.
- As tabelas `payment_methods`, `payments` e `payment_notification_outbox` não permitem acesso direto a `anon` ou `authenticated`; as rotas do servidor validam a sessão e usam a chave de serviço apenas no servidor.

## Notificações Telegram

O registo e a verificação de um pagamento criam eventos numa fila persistente, com uma chave única por pagamento e tipo de evento. O servidor tenta enviar a mensagem logo após a ação. Falhas ficam registadas e voltam a ser tentadas com atraso crescente, até oito tentativas; o cron já configurado em `vercel.json` também drena a fila diariamente.

As mensagens incluem código da reserva, quarto, datas, modalidade, valor, método e estado. Não incluem nome, telefone, referência de pagamento, cartão ou credenciais. O link abre a área de pagamentos protegida pelo login; a mensagem nunca altera o estado oficial. Uma indisponibilidade do Telegram não desfaz um registo nem uma verificação já gravada.

Configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` e `APP_BASE_URL` nos ambientes de servidor local e Vercel. Os valores de produção não devem ser adicionados ao Git nem expostos ao navegador. A Vercel Cron é executada em funções serverless, sem processo permanente.

## Migração

O ensaio `supabase db push --linked --dry-run` mostrou apenas `20261208090000_payment_records.sql`. A migração foi aplicada com `supabase db push --linked` e verificada no projeto ligado. Foram confirmadas as três tabelas e as funções RPC de criação/atualização e envio da fila.

## Exportação semanal

Pagamentos registados durante a semana ficam disponíveis num CSV próprio e no relatório imprimível/PDF da Fase 2. A exportação inclui os dados operacionais e de auditoria necessários para reconciliação interna.

## Operação no painel

1. Abra **Pagamentos → Métodos de pagamento** e adicione os métodos que o resort realmente utiliza.
2. Em **Associar pagamento a uma reserva**, selecione a reserva, o método e o valor; a referência é opcional.
3. Use **Verificar pagamento** somente depois da conferência operacional. Para corrigir um registo, use **Anular** e guarde o motivo; não apague o histórico.
4. Consulte os CSV semanais e o relatório imprimível em **Exportações semanais**.

Esta fase regista pagamentos manualmente; não processa cobranças nem substitui uma reconciliação com o meio de pagamento utilizado.
