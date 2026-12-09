# Fase 2 — Exportações semanais

**Estado:** implementação adicionada ao ramo `dev`; a equipa pode abrir a secção no painel e validar no ambiente de desenvolvimento.

## Utilização

No painel administrativo, abra **Exportações semanais**, escolha uma semana e descarregue os CSVs de reservas ou atividades. O CSV usa ponto e vírgula e BOM UTF-8 para abrir corretamente em folhas de cálculo em português. Também pode abrir o relatório imprimível e selecionar **Imprimir / guardar PDF** no navegador.

As semanas seguem o calendário ISO, de segunda-feira a domingo. A pesquisa e os limites dos relatórios usam o fuso `Africa/Luanda`; a semana é filtrada como intervalo semiaberto, desde segunda às 00:00 até à segunda seguinte às 00:00.

## Dados incluídos

- **Reservas:** pedidos criados na semana escolhida, com código, estado, quarto, modalidade, intervalo da estadia, hóspedes, contacto, observações e data de criação.
- **Atividades:** eventos de reserva e ações administrativas cujo registo de auditoria ocorreu na semana escolhida.
- **PDF:** resumo por estado, reservas e contactos, observações existentes, pagamentos registados, registos de contacto e histórico de atividades.

Os pagamentos podem ser descarregados num CSV separado e aparecem também no relatório imprimível; a exportação inclui método, valor, estado e autoria, sem dados de cartão. A Fase 5 acrescenta um CSV de contactos e notas operacionais, incluídos também no relatório imprimível. A Fase 1 de cópias de segurança permanece pendente para quando o site estiver pronto para receber clientes.

## Acesso e proteção

- A API valida a sessão administrativa no servidor antes de consultar ou exportar dados.
- As consultas usam a credencial Supabase de servidor; nenhuma chave é enviada ao navegador.
- Respostas não são guardadas em cache e os endpoints têm limite de pedidos.
- Campos CSV iniciados por caracteres de fórmula são neutralizados para evitar execução de fórmulas em folhas de cálculo.
- Os relatórios contêm dados pessoais de clientes. Guarda os ficheiros apenas em dispositivos e localizações autorizados pela equipa.

## Implementação

Não é necessária uma migração de base de dados. Os relatórios consultam as tabelas `reservations`, `rooms`, `stay_modes`, `reservation_audit` e `admin_audit_log`. A criação de PDF usa a função de impressão do navegador e não adiciona dependências nem processos permanentes, sendo compatível com funções serverless.
