# Resend: email transacional e newsletter

## Estado desta implementação

- Os avisos de reserva já usam a fila de emails do Supabase. O transporte continua no servidor e pode usar Resend por SMTP.
- Os formulários da Home e do rodapé pedem consentimento explícito e guardam apenas o email, a data/versão do consentimento, a origem e o estado no Supabase.
- Só administradores podem descarregar a lista CSV em **Administração → Exportações semanais → Newsletter**.
- O CSV não é enviado automaticamente para a Resend. A lista é importada manualmente no painel da Resend, sem colocar uma chave de acesso total à gestão de contactos no site.
- A conta Resend foi ligada ao Codex por OAuth. Ainda não foi configurado domínio, remetente, chave SMTP ou campanha.

## O que falta para enviar emails reais

1. Comprar ou escolher um domínio controlado pelo resort.
2. Na Resend, adicionar um subdomínio dedicado ao envio, por exemplo `mail.<domínio-do-resort>`.
3. Copiar para o fornecedor DNS os registos DKIM e SPF que a Resend mostrar, verificar o domínio e publicar um registo DMARC.
4. Criar uma chave **Sending access** restrita ao domínio verificado. Não usar uma chave Full access no website.
5. Em Vercel → Project → Settings → Environment Variables, definir estas variáveis em Preview e Production:

   ```text
   SMTP_HOST=smtp.resend.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=resend
   SMTP_PASSWORD=<chave Resend Sending access>
   SMTP_FROM=Villa ValRosa Resort <reservas@mail.<domínio-do-resort>>
   ```

6. Fazer um deployment e testar primeiro com uma reserva enviada para o email da própria equipa. Confirmar no painel Resend que ficou como entregue.

Sem domínio verificado, a Resend só permite o remetente de teste `onboarding@resend.dev`, destinado à conta de teste; isso não serve para enviar emails a clientes.

## Ativar a tabela de subscritores

Antes de publicar as caixas de inscrição, aplicar a migration `20261215160000_newsletter_subscribers.sql` no Supabase. A tabela bloqueia acesso direto de `anon` e `authenticated`; as rotas do servidor usam a chave secreta do Supabase.

Depois de aplicar a migration, testar uma inscrição com um email da equipa e confirmar que a linha aparece em `newsletter_subscribers` com `status = subscribed` e `consented_at` preenchido. A rota pública tem proteção BotID, verificação de origem e limite de pedidos.

## Operação de marketing

Quando o domínio estiver verificado e houver uma campanha aprovada:

1. Descarregar o CSV de inscritos na área de exportações do painel.
2. Importar os contactos com consentimento no painel Resend.
3. Criar um Broadcast com o conteúdo, destinatários e link de cancelamento de subscrição.
4. Enviar primeiro um teste à equipa; rever conteúdo e destinatários antes de enviar a campanha.
5. Manter as baixas de subscrição sincronizadas e não voltar a importar contactos que já cancelaram.

O formulário apenas regista subscrições. Não envia campanhas nem emails de confirmação até existir domínio de envio verificado e um fluxo de marketing aprovado.
