# Fase 9 — Plano de testes e verificações autorizadas

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Selecionar verificações proporcionais às findings das fases anteriores. Planeamento não significa execução. Executar somente os testes locais não destrutivos abrangidos pela autorização; pedir autorização para tráfego externo, custos ou alterações de estado.

## Plano

| Teste | Finding/requisito | Ambiente | Dados | Efeito/custo | Autorização | Resultado |
|---|---|---|---|---|---|---|
| Unitário/validação | A preencher | Local | Sintéticos | Baixo | A preencher | Por executar |
| Autorização/API | A preencher | Local/staging autorizado | Contas de teste | Potencial alteração de estado | Necessária para staging | Por executar |
| SQL concorrência/RLS | A preencher | PostgreSQL local/staging | Sintéticos | Escritas no ambiente | Confirmar antes | Por executar |
| DAST passivo | A preencher | Local/staging autorizado | Sintéticos | Requests HTTP | Confirmar alvo | Por executar |
| Performance/carga | A preencher | Ambiente isolado | Sintéticos | Pode gerar custo/carga | Aprovação explícita | Não autorizado por defeito |

## Regras de execução

- Registar comando, versão de ferramenta, ambiente, data, resultado e limitações.
- Não instalar ferramentas sem avaliar origem e efeitos.
- Não usar tokens de produção em comandos que possam aparecer em logs/histórico.
- Não executar compra, pagamento, mensagem real, email real ou testes de carga em produção.
- Um teste aprovado não prova segurança geral; um scanner limpo não elimina riscos.

## Resultado e limitações

**Testes planeados:** A preencher.  
**Testes executados:** A preencher.  
**Testes não executados e razão:** A preencher.  
**Findings confirmados/rejeitados:** A preencher.
