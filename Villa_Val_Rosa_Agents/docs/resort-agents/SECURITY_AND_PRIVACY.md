# Segurança defensiva e privacidade
Checklist técnico, não parecer jurídico nem certificação RGPD.
## Controlos a verificar conforme arquitetura
- Dados e inventário de pontos de recolha, tratamento, finalidades, retenção, eliminação, controlo de acessos e fornecedores.
- Segredos server-side; variáveis por nome/presença apenas; exclusão de chaves de Git e bundles; procedimento de rotação se necessário.
- Autorização por recurso e ações, autenticação/sessões se aplicáveis, cookies, validação servidor, queries seguras, XSS, CSRF, CORS.
- Rate limiting, proteção de spam e repetição de reservas; verificação de cabeçalhos CSP/HSTS/frame-ancestors/X-Content-Type-Options/Referrer-Policy/Permissions-Policy conforme compatibilidade.
- Dependências e atualizações auditadas; integração Vercel/CI, permissões mínimas, alertas, proteção de logs e backup.
- Verificar se analytics/cookies/terceiros implicam requisitos de informação, consentimento e direitos; não adicionar tecnologia de rastreio por conta própria.
## Procedimento
Não recolher PII ou credenciais reais. Usar apenas dados fictícios, ambiente isolado, inspeção estática e testes de baixo impacto autorizados. Sem ataques ativos a produção. Não introduzir dependências ou mudar políticas de segurança sem validação/escopo aprovado. Sinalizar vulnerabilidades com evidência redigida, condição de exploração, impacto, correção, método não destrutivo de validação e risco residual.
Quando for necessário emitir conclusão legal, pedir validação de profissional competente ou verificar orientação oficial aplicável à operação e aos titulares; não assumir jurisdição apenas pelo idioma do site.
