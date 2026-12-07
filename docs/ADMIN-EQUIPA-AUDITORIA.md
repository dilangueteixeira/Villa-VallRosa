# Equipa e histórico administrativo

## Preparação do Supabase

1. Abra o **SQL Editor** do projeto Supabase.
2. Execute o conteúdo completo de `supabase/migrations/20261124120000_admin_equipa_historico_global.sql`.
3. Confirme que `public.admin_audit_log` e a função `public.admin_activity_feed` existem antes de enviar convites.

A API bloqueia o envio de convites se a tabela de auditoria ainda não estiver disponível. Alterações de função também são revertidas se o registo de auditoria falhar.

## Email de convite

- Defina `APP_BASE_URL` como a origem pública do site, sem caminho, por exemplo `https://preview.exemplo.com`.
- Em **Authentication → URL Configuration → Redirect URLs**, permita `APP_BASE_URL/admin/ativar`.
- Configure o envio de email do Supabase para os convites chegarem às pessoas da equipa.
- Para testar com outras pessoas, use uma URL Preview acessível. `localhost` só abre no computador onde o servidor está a correr.

O convite abre a página de ativação, onde a pessoa define a própria palavra-passe. O painel nunca pede nem armazena a palavra-passe de outra pessoa.

## Funções

- **Administrador:** gere reservas, quartos, bloqueios e contas da equipa; pode convidar administradores ou pessoas de operações.
- **Operações:** consulta reservas e calendário, e trata pedidos de reserva conforme as permissões existentes no servidor.

O painel impede que alguém altere a própria função ou desative a própria conta. Também impede a desativação ou despromoção do último administrador ativo. Para retirar acesso, desative a conta; não a apague, para manter a identificação no histórico.

## Identidade e sessões

Cada membro deve usar uma conta individual do Supabase Auth. O cookie de sessão é `HttpOnly`, `SameSite=Strict` e `Secure` em produção. As novas ações administrativas guardam o ID, o email e a função do autor no momento da ação. Os eventos de reserva existentes mantêm o ID do autor e associam-no à conta Supabase. O histórico do navegador não participa da autenticação.

O ambiente local foi configurado com `ADMIN_AUTH_BYPASS=false` para que as ações locais usem a identidade real do utilizador autenticado. Reinicie `npm run dev` depois de alterar `.env.local`.
