# Quartos, reservas e Telegram

## Estado deste projeto

O schema foi aplicado ao projeto Supabase `villa-valrosa`. A migração cria o catálogo, as modalidades, as reservas, os bloqueios, o histórico e uma fila de notificações. O site lê quartos publicados no Supabase e usa endpoints server-side para consultar disponibilidade e criar pedidos pendentes.

O painel está disponível em `/admin`. O URL seguro da notificação abre o painel e destaca o pedido selecionado depois da autenticação.

## Painel administrativo

O painel organiza a visão geral, reservas, calendário e quartos numa navegação lateral adaptável. A lista de reservas pesquisa código, nome, email e telefone; filtra estado, quarto, modalidade e intervalo de datas; ordena por código, entrada e criação; e usa paginação server-side. A ficha carrega o histórico de auditoria e mantém confirmação, rejeição, cancelamento e reagendamento protegidos por Supabase Auth com `app_metadata.role = admin`.

As reservas manuais são verificadas na base de dados contra reservas, retenções pendentes e bloqueios; a criação pode ser pendente ou confirmada e fica auditada. A modalidade de 24 horas aceita entrada e saída com várias diárias. Clientes, conversas, pagamentos, equipa e configurações aparecem como módulos por configurar: não existem ainda tabelas ou fluxos funcionais para esses dados.

## Estadas de vários dias

Na modalidade de 24 horas, o hóspede escolhe a data de entrada e a data de saída; cada diária decorre das 12:00 às 12:00 do dia seguinte. O preço apresentado é o preço da modalidade multiplicado pelo número de diárias. A pesquisa e a criação do pedido validam o intervalo completo contra reservas pendentes válidas, reservas confirmadas e bloqueios do quarto, com intervalo `[entrada, saída)` para permitir uma nova entrada precisamente à hora da saída anterior. O calendário distingue dias sem quartos livres e dias com disponibilidade parcial. As cores são uma indicação diária; a verificação definitiva considera todo o intervalo escolhido.

## Variáveis de ambiente

Use `.env.example` como referência e configure os valores secretos no ambiente local ou nas variáveis do projeto Vercel. Nunca use o prefixo `NEXT_PUBLIC_` nestas variáveis:

- `SUPABASE_URL` e `SUPABASE_ANON_KEY`: leitura do catálogo público.
- `SUPABASE_SERVICE_ROLE_KEY`: apenas nos endpoints server-side; permite RPCs de disponibilidade/reserva e fila de notificações.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` e `APP_BASE_URL`: envio das notificações.
- `CRON_SECRET`: protege a execução agendada da fila.

As chaves Supabase fornecidas durante a configuração foram gravadas apenas em `.env.local`, que está abrangido por `.gitignore`. A chave privilegiada foi partilhada em texto no chat; revogue-a e crie outra antes de publicar. Atualize também o `.env.local` e o ambiente Vercel com a nova chave.

## Criar e validar o bot

1. Crie um bot no Telegram com o `@BotFather` e guarde o token num gestor de segredos.
2. Adicione o bot ao grupo privado da equipa. Envie uma mensagem explícita ao bot no grupo, como `/start`, para que o update seja entregue mesmo com o modo de privacidade ativo.
3. Consulte `getUpdates` da Bot API e localize `message.chat.id` na mensagem do grupo. Grupos e supergrupos usam normalmente identificadores negativos. Trate a resposta como dado sensível e não a guarde no repositório.
4. Configure `TELEGRAM_CHAT_ID`. Valide o destino enviando uma mensagem de teste com a Bot API e confirme que chegou ao grupo.
5. Configure `APP_BASE_URL` com o domínio de produção. O link de reserva só ficará utilizável depois de existir a rota de painel autenticada indicada acima.

O método oficial `getUpdates` e a forma dos identificadores de chat estão documentados na [Telegram Bot API](https://core.telegram.org/bots/api) e nas [FAQ de bots](https://core.telegram.org/bots/faq).

O ID configurado localmente foi verificado pela Bot API como um chat privado. Para notificações ao grupo, obtenha o ID do grupo (normalmente negativo), envie uma mensagem no grupo depois de adicionar o bot e use `message.chat.id` do respetivo update. Não use um ID de chat privado como destino operacional do grupo.

## Repetições e Vercel Hobby

Cada pedido confirmado pela base de dados cria uma entrada de outbox. O envio é tentado pelo endpoint do pedido e falhas ficam registadas com atraso exponencial. A função `/api/notifications/dispatch` também drena a fila diariamente. A reserva permanece pendente no Supabase mesmo que o Telegram falhe.

No plano Hobby, Vercel Cron aceita no máximo uma execução diária e a hora pode variar até 59 minutos; não há repetição automática de uma execução falhada. Por isso, a tentativa imediata é feita na chamada serverless do pedido e o cron diário é uma recuperação para falhas. [Limites do Cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) · [Gestão e falhas do Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs).

## Operações seguintes

- Configure as variáveis no Vercel e publique uma deployment para ativar `vercel.json`.
- Crie/autorize os utilizadores administrativos em Supabase Auth e defina `app_metadata.role` como `admin` antes do acesso ao painel. A autorização verifica `app_metadata` no servidor em cada pedido.
- Configure o canal de comunicação ao cliente antes de usar confirmação operacional.
- Para editar o catálogo enquanto o painel não existe, use apenas o dashboard Supabase com um utilizador autorizado. `is_published`, `is_bookable` e `operational_status` são campos distintos; um quarto só aparece no site quando publicado e só pode ser pedido quando operacional e reservável.
