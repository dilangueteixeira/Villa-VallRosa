# Fase 1 — Backups e recuperação

**Data de atualização:** 7 de dezembro de 2026

**Estado:** pendente por decisão do utilizador. O primeiro backup integral será feito quando o site estiver pronto para receber clientes. A cópia local do código foi criada; ainda não foi gerado dump da base de dados nem cópia cifrada no OneDrive. O utilizador confirmou que o disco C: está cifrado com `Protection On` (used-space-only).

## Destinos

| Cópia | Localização | Estado |
| --- | --- | --- |
| Código e ficheiros públicos do site | `C:\Users\dilan\Documents\Backup\Villa-ValRosa\2026-12-06\Villa-ValRosa-source-dev-2fbd0f5.zip` | Criada a partir do commit `2fbd0f55fccd477d11dbd0210e97d681105dcae1` do ramo `dev`; 48 334 668 bytes; SHA-256 `A733460A1F435FE680C3E4F0591E28C96C32F52131BE61A0B3BFFF94448898`; validada com 7-Zip; não contém `.env.local`, dependências nem dados de clientes. |
| Base de dados Supabase | Pasta local de backup, junto ao arquivo do código | Ainda não exportada. A rotina pede a password num prompt mascarado e não a inclui no script. |
| Segunda cópia | `C:\Users\dilan\OneDrive\Backups\Villa-ValRosa` | Destino escolhido. Só receberá cópias cifradas depois de estas serem geradas e verificadas. |

O arquivo do código contém os ficheiros versionados no commit estável, incluindo migrações e conteúdo público. As imagens e vídeos do site estão no próprio repositório; a consulta de metadados ao Supabase não encontrou buckets de Storage. O resultado não substitui uma verificação de Storage após a criação futura de buckets.

## O que falta para o primeiro backup completo

1. Abrir PowerShell como administrador na pasta do repositório e executar `powershell -ExecutionPolicy Bypass -File .\scripts\backup-phase1.ps1`. O script confirma BitLocker, cria um snapshot do commit limpo, liga a CLI ao projeto, exporta esquema/dados/roles, cifra o pacote com GPG, verifica a decifragem e copia o artefacto cifrado para o OneDrive. Se não houver roles personalizadas, inclui uma nota vazia nessa parte.
2. Na ligação da CLI, carregar Enter quando for pedida a password opcional. Depois introduzir a password real no prompt mascarado do script; ela é usada apenas para os dumps e removida do ambiente do processo no fim. Não a enviar no chat, pôr no Git nem escrever num comando guardado no histórico.
3. Escolher uma frase secreta forte no prompt do GPG e guardá-la num gestor de passwords ou noutro meio separado do arquivo. O script volta a pedir a frase para verificar o pacote.
4. Confirmar no ícone do OneDrive que a sincronização terminou. O script compara os hashes do ficheiro local e da cópia na pasta sincronizada.
5. Fazer um exercício de restauro numa base Supabase de desenvolvimento, sem substituir a base ativa. Só marcar o backup como válido depois de confirmar esquema, dados, acesso ao painel e leitura dos registos restaurados.

### Limites do dump

O dump da CLI deve ser tratado como backup do esquema/dados da aplicação. As cópias SQL da CLI não incluem os esquemas geridos pelo Supabase, incluindo Auth e Storage. Não foi criado qualquer backup de utilizadores Auth nesta fase; confirmar o método de recuperação de contas antes de considerar a recuperação integral do painel concluída. Também não existem objetos de Storage a exportar segundo a consulta de metadados feita nesta data. Ver [referência do comando `supabase db dump`](https://supabase.com/docs/reference/cli/supabase-db-dump) e [documentação de backups Supabase](https://supabase.com/docs/guides/platform/backups).

### Verificação e recuperação

- Confirmar data, tamanho e SHA-256 de cada arquivo.
- Manter o arquivo cifrado intacto e guardar a frase secreta separadamente.
- Para abrir um arquivo GPG, usar `gpg --decrypt --output <arquivo-restaurado> <arquivo-cifrado.gpg>` num computador autorizado e fornecer a frase secreta no prompt do GPG. Verificar o hash do arquivo restaurado antes de o usar.
- Restaurar a base de dados apenas para um projeto de desenvolvimento ou recuperação isolado. Aplicar primeiro o esquema e depois os dados, usando a connection string obtida localmente e sem a guardar no histórico do terminal.
- Nunca testar restauro sobre o projeto de produção.

## Rotação e conservação

Aplicar a rotação aprovada na Fase 0: cópias diárias por 7 dias, semanais por 12 semanas e mensais por 12 meses. A rotação continua manual até existir uma rotina automatizada, e deve ser registada após cada cópia. Não apagar uma versão anterior até confirmar a integridade da nova cópia local e da segunda localização.

## Registo desta execução

- Projeto Supabase ativo: `villa-valrosa` (`vqitkzqoqibxbdxpoaiv`), estado `ACTIVE_HEALTHY`.
- Cópia de código: commit `2fbd0f55fccd477d11dbd0210e97d681105dcae1`, ramo `dev`.
- Verificação do ZIP: 7-Zip confirmou que os 259 elementos do arquivo podem ser lidos; não foram encontrados caminhos de ambiente, dependências ou artefactos temporários.
- OneDrive: destino `C:\Users\dilan\OneDrive\Backups\Villa-ValRosa` confirmado; a pasta de data criada na primeira execução está vazia.
- Credencial de base de dados: não encontrada no ambiente nem no `.env.local`; não foi impressa nem copiada.
- Cifragem do disco local: o utilizador confirmou `used space only encrypted, protection on`; a chamada de verificação deste ambiente não tem privilégios de administrador.
- Rotina local preparada em `scripts/backup-phase1.ps1`; não foi executada porque exige a introdução da password da base de dados e frase secreta diretamente nos prompts locais.
- Tentativa de 7 de dezembro: a ligação local do projeto terminou, mas a password da base foi submetida vazia; o script parou antes de criar dumps. A pasta temporária foi limpa e não houve cópia para o OneDrive. Os metadados gerados pela ligação Supabase permanecem locais e estão agora excluídos do Git.
- Nenhum dump SQL com dados pessoais foi criado nesta execução.
- Nenhum arquivo não cifrado foi copiado para o OneDrive.
