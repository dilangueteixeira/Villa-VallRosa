# Matriz de verificação inicial
Adaptar aos fluxos realmente existentes; todos os testes estão pendentes.
| Caso | Esperado | Ambiente | Estado |
|---|---|---|---|
| T01 Páginas e links públicos | Navegação sem erro inesperado | Local/preview autorizado | Pendente |
| T02 Mobile/desktop | Sem cortes, sobreposições ou perda de funções | Local/preview | Pendente |
| T03 Teclado, foco, labels | Ações acessíveis | Local/preview | Pendente |
| T04 Reserva válida (se existente) | Resultado coerente com regra real | Isolado, dados fictícios | Pendente |
| T05 Entrada inválida | Mensagem clara, sem persistência inválida | Isolado | Pendente |
| T06 Reserva repetida / falha | Comportamento consistente, sem duplicação indevida | Isolado | Pendente |
| T07 Autorização (se aplicável) | Acesso restrito ao permitido | Isolado, identidades fictícias | Pendente |
| T08 Logs/respostas | Sem exposição indevida de dados | Isolado | Pendente |
| T09 SEO | Indexação coerente com páginas públicas | Inspeção estática/local | Pendente |
| T10 Desempenho | Sem regressão relevante contra baseline | Método comparável | Pendente |
| T11 Build/lint/tipos/testes | Comandos existentes concluídos sem falha crítica | Local seguro | Pendente |
Usar estados passou/falhou/bloqueado/não aplicável; preencher comando, evidência, data, ambiente, responsável e repro. Um caso bloqueado não é aprovado.
