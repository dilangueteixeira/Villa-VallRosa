# Fase 1 — Backups e recuperação

**Data de atualização:** 6 de dezembro de 2026  
**Estado:** em curso. A cópia local do código foi criada; o backup da base de dados e a cópia cifrada no OneDrive aguardam a introdução local da password da base de dados e a definição da frase secreta de cifragem.

## Destinos

| Cópia | Localização | Estado |
| --- | --- | --- |
| Código e ficheiros públicos do site | `C:\Users\dilan\Documents\Backup\Villa-ValRosa\2026-12-06\Villa-ValRosa-source-dev-2fbd0f5.zip` | Criada a partir do commit `2fbd0f55fccd477d11dbd0210e97d681105dcae1` do ramo `dev`; 48 334 668 bytes; SHA-256 `A733460A1F435FE680C3E4F0591E28C96C32F52131BE61A0B3BFFF94448898`; validada com 7-Zip; não contém `.env.local`, dependências nem dados de clientes. |
| Base de dados Supabase | Pasta local de backup, junto ao arquivo do código | Ainda não exportada. A CLI está instalada e autenticada, mas o projeto não está ligado localmente e a password da base de dados não está configurada neste computador. |
| Segunda cópia | `C:\Users\dilan\OneDrive\Backups\Villa-ValRosa` | Destino escolhido. Só receberá cópias cifradas depois de estas serem geradas e verificadas. |

O arquivo do código contém os ficheiros versionados no commit estável, incluindo migrações e conteúdo público. As imagens e vídeos do site estão no próprio repositório; a consulta de metadados ao Supabase não encontrou buckets de Storage. O resultado não substitui uma verificação de Storage após a criação futura de buckets.

## O que falta para o primeiro backup completo

1. Confirmar que o disco local usado para os dumps está cifrado. O estado de cifragem do disco deste computador não pôde ser confirmado; por isso, ainda não foi escrito nenhum SQL com dados pessoais.
2. No terminal local, ligar a CLI ao projeto Supabase `vqitkzqoqibxbdxpoaiv` e fornecer a password da base de dados diretamente no prompt da CLI. Não enviar a password no chat, não a pôr no Git e não a escrever num comando guardado no histórico.
3. Exportar esquema, dados e funções/roles personalizadas com a CLI Supabase. Consultar `supabase db dump --help` na versão instalada antes de executar; no momento desta verificação é a CLI `2.90.0`, e o Docker está disponível. O dump predefinido contém esquema, não os dados nem as roles.
4. Arquivar o esquema, os dados e o snapshot do código fora do repositório Git. Não guardar exports com dados pessoais em `public`, OneDrive sem cifragem ou no Git.
5. Cifrar o arquivo com GPG/Symmetric AES-256, escolhendo a frase secreta no prompt interativo do GPG. Guardar a frase secreta num gestor de passwords ou noutro meio separado do arquivo. Não usar opções que coloquem a frase secreta na linha de comando.
6. Gerar SHA-256, copiar o arquivo cifrado para o destino local e para `C:\Users\dilan\OneDrive\Backups\Villa-ValRosa`, e comparar os hashes dos dois exemplares.
7. Fazer um exercício de restauro numa base Supabase de desenvolvimento, sem substituir a base ativa. Só marcar o backup como válido depois de confirmar esquema, dados, acesso ao painel e leitura dos registos restaurados.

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
- OneDrive: pasta `C:\Users\dilan\OneDrive\Backups\Villa-ValRosa\2026-12-06` criada, ainda sem ficheiros.
- Credencial de base de dados: não encontrada no ambiente nem no `.env.local`; não foi impressa nem copiada.
- Cifragem do disco local: não confirmada; não foi escrito dump da base de dados.
- Nenhum dump SQL com dados pessoais foi criado nesta execução.
- Nenhum arquivo não cifrado foi copiado para o OneDrive.
