# Fase 0 — Acesso, retenção e ponto de recuperação

**Data:** 6 de dezembro de 2026
**Estado:** prazos aprovados pelo responsável do resort em 6 de dezembro de 2026. A aprovação não ativa eliminação automática.

## Acesso aos dados

| Perfil | Acesso previsto | Limites |
| --- | --- | --- |
| Visitante/cliente | Consulta apenas informação publicada e submete o próprio pedido de reserva. | Não consulta reservas, contactos, pagamentos, notas internas nem dados de outros clientes. |
| Operações (`staff`) | Consulta reservas e calendário e trata pedidos dentro das permissões já aplicadas pela API. | Não gere quartos, bloqueios ou contas da equipa; ações sobre reservas confirmadas ficam sujeitas às permissões do servidor. |
| Administrador (`admin`) | Gere reservas, quartos, bloqueios e contas da equipa. Será o perfil autorizado a exportar registos quando essa função for adicionada. | Conta individual; não partilhar credenciais. Desativar a conta para retirar acesso, preservando a autoria no histórico. |
| Desenvolvimento | Acesso ao repositório privado e a ambientes de desenvolvimento. | Acesso a dados reais apenas quando necessário, autorizado e temporário. Nunca guardar exports ou credenciais no Git. |
| Servidor da aplicação | A chave privilegiada Supabase é usada apenas em rotas server-side que precisam dela. | Nunca disponibilizar `service_role`, token Telegram ou segredos em código enviado ao browser. |
| Grupo privado do Telegram | Recebe o mínimo necessário para a operação: código, quarto, intervalo, modalidade, estado e ligação ao painel. | É canal interno de notificação; não confirma, rejeita nem altera reservas. A base de dados e o painel mantêm o estado oficial. |
| Responsáveis pelas cópias | Acesso apenas aos arquivos de backup e exports necessários para recuperação. | Cópias cifradas, protegidas por autenticação e guardadas fora do repositório. |

Cada membro da equipa deve ter uma conta própria no Supabase Auth. As funções são atribuídas em `app_metadata`; `user_metadata` não é fonte de autorização. A sessão administrativa usa cookie protegido e as ações registam o autor. O histórico do navegador não concede acesso.

O código prevê `admin` e `staff`, mas o estado de RLS, dos utilizadores e das permissões no projeto Supabase ativo ainda precisa de validação antes de confiar nestes perfis em produção. O bypass de autenticação só pode existir em desenvolvimento local.

Os módulos de clientes, pagamentos e conversas ainda não estão implementados. Pagamentos, quando adicionados, devem guardar apenas dados operacionais (valor, método, estado, referência e responsáveis pelo registo/verificação), nunca número de cartão, PIN ou credenciais bancárias.

## Prazos de conservação aprovados

Os prazos abaixo foram aprovados para orientar a implementação. Nenhuma eliminação automática está ativa. Antes de automatizar a eliminação de registos financeiros, validar o prazo com contabilista/assessoria local. Registos sujeitos a disputa, obrigação legal ou necessidade operacional documentada ficam retidos até essa condição terminar.

| Registo/arquivo | Prazo aprovado | Ação prevista no fim do prazo |
| --- | --- | --- |
| Pedidos expirados ou rejeitados sem reserva | 90 dias após o estado final | Apagar ou anonimizar dados de contacto, se não houver disputa. |
| Dados de contacto associados a uma reserva concluída/cancelada | 24 meses após o fim da estadia ou cancelamento | Apagar ou anonimizar o que já não seja necessário; preservar referências não identificáveis necessárias ao histórico. |
| Notas de comunicação operacional | 12 meses após fecho do assunto | Apagar, salvo ligação a disputa ou reserva ainda ativa. |
| Metadados de pagamentos, quando o módulo existir | 5 anos, sujeito a validação contabilística local | Conservar apenas o registo financeiro necessário; nunca dados de cartão ou acesso bancário. |
| Histórico de auditoria administrativa | 24 meses | Arquivar ou eliminar de modo controlado, preservando a integridade de ações ainda em análise. |
| Exports semanais CSV/PDF | 12 meses | Apagar cópias vencidas de todas as localizações controladas. |
| Backups cifrados da base de dados e ficheiros | Diários: 7 dias; semanais: 12 semanas; mensais: 12 meses | Rotação automática ou manual, com confirmação de que a cópia expirada foi removida das localizações controladas. |
| Folha local usada durante falha de serviço | Até reconciliação com o sistema e, no máximo, 30 dias após a reposição | Confirmar importação e destruir cópias locais temporárias. |

## Cópias e recuperação

- O Git guarda código, documentação e migrações; nunca guarda `.env.local`, credenciais, exports de clientes ou dumps da base de dados.
- Manter pelo menos uma cópia cifrada no computador designado e uma segunda cópia numa localização protegida e independente. O destino escolhido para a segunda cópia é o OneDrive; a cópia cifrada ainda não foi colocada lá.
- Restringir a segunda localização a dois responsáveis nomeados pelo resort; retirar o acesso quando deixarem essa função.
- A cópia só é considerada válida depois de se confirmar o ficheiro, a data, o tamanho, a cifragem e o sucesso de um exercício de restauro.
- Exports semanais devem ser gerados por utilizador autorizado, incluir intervalo e hora de geração e ser organizados para consulta/impressão. Guardar a password/chave de cifragem separadamente do ficheiro.

## Estado Git desta fase

A visibilidade do repositório `Villa-VallRosa` aparece como privada no GitHub Desktop. O ramo `dev` foi sincronizado com `origin`, incluindo o snapshot limpo e este documento. `.env.local`, `.next`, `node_modules` e outros artefactos locais permanecem no computador e não fazem parte do ramo. A versão anterior está preservada apenas como recuperação local.

## Decisões e validações pendentes

1. Nomear os responsáveis pela cópia local e pelo OneDrive.
2. Confirmar no Supabase ativo os utilizadores, funções, RLS e políticas antes de permitir acesso a registos reais.
3. Confirmar que as credenciais privilegiadas Supabase e Telegram anteriormente partilhadas foram rodadas e atualizadas nos ambientes necessários.
