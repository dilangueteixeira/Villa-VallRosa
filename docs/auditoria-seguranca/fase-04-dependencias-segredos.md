# Fase 4 — Dependências e segredos

**Estado:** Concluída — revisão local e consulta de advisories
**Data:** 12-12-2026
**Commit analisado:** `7893b472` (`main`)
**Alterações na aplicação:** Nenhuma
**Testes ou instalações:** Não executados

## Objetivo e método

Foram revistos `package.json`, `package-lock.json`, `.gitignore`, `.gitattributes`, `.env.example`, a presença de `.env.local`, `vercel.json`, referências Git locais e o conteúdo versionado relevante. Os valores de variáveis, tokens e credenciais foram mantidos ocultos na saída e não foram escritos neste relatório.

Foi executado `npm audit --package-lock-only --json` e, em separado, `npm audit --package-lock-only --omit=dev --json`. Estes comandos consultam o registo npm com nomes e versões das dependências; não enviam código-fonte nem credenciais. O uso de `--package-lock-only` evita usar `node_modules` como fonte da árvore e não instala nem atualiza pacotes. A documentação do npm descreve os dados enviados ao endpoint de advisories ([npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/)).

Também foi feita uma pesquisa local e redigida de formatos conhecidos de credenciais nos ficheiros de projeto acompanhados pelo Git e no histórico local acessível. Não foi usado scanner online de segredos. Dependências vendorizadas em `node_modules` foram excluídas da pesquisa de credenciais do código próprio; são tratadas separadamente como problema de repositório.

## Resultado dos controlos

| Área | Estado | Evidência local |
|---|---|---|
| Manifest e lockfile | PASS | `package.json` tem dependências diretas e scripts; `package-lock.json` usa lockfile v3 e resolve versões exatas. Não houve instalação nem alteração do lockfile. |
| Advisories de todas as dependências | FAIL | Auditoria npm em 12-12-2026: 2 pacotes vulneráveis reportados — 1 crítico e 1 baixo; 0 moderados/altos adicionais. Os dois pacotes são dependências de desenvolvimento indiretas. |
| Dependências de produção | PASS limitado | `npm audit --package-lock-only --omit=dev`: 0 vulnerabilidades reportadas nas dependências de produção. Isto não é garantia de ausência de risco de cadeia de fornecimento. |
| Segredos nos ficheiros atuais versionados | PASS limitado | A pesquisa por formatos conhecidos não encontrou correspondências nos ficheiros próprios acompanhados pelo Git. Os campos sensíveis de `.env.example` foram classificados como placeholders; nenhum valor foi incluído no relatório. |
| Segredos no histórico Git local | FAIL | O ref local de backup `refs/codex/backups/phase0-dev-preclean-123761b0` alcança o commit `861f9be7`, que contém `.env.local` com valores nos formatos de uma chave Supabase privilegiada e de um token de bot Telegram. Um log de desenvolvimento no mesmo commit contém uma string JWT-formada, cuja função/validade não foi confirmada. Nenhum valor é reproduzido aqui. |
| Estado de `.env.local` atual | PASS limitado | O ficheiro existe no diretório de trabalho, está ignorado por `.gitignore:33-35` e não aparece na árvore atual do Git. Não foram lidos nem comparados os seus valores. |
| Exclusões de repositório | PARTIAL | `.gitignore` cobre `node_modules`, `.next`, `.vercel` e `.env*`, com exceção explícita para `.env.example`. Contudo, `node_modules` já está acompanhado pelo Git; regras de ignore não removem ficheiros já versionados. |
| Instalação de dependências | PARTIAL | O lockfile marca `unrs-resolver@1.12.2` com `hasInstallScript`; o pacote declara `postinstall: node postinstall.js` e é dependência transitiva de `eslint-import-resolver-typescript`. O script não foi executado nesta fase. Não existe `.npmrc` com política de scripts. |
| CI e atualização de dependências | PARTIAL | Não há workflows em `.github/workflows`. `vercel.json` define um cron, não um pipeline de CI. O estado de verificações obrigatórias, Dependabot, secret scanning, push protection e proteção de branches no GitHub não foi consultado. |
| Referências remotas | NOT VERIFIED | Há `origin/main` e `origin/dev` no clone local, mas não foi contactado o GitHub. Estes refs locais não incluem `861f9be7`; isso não demonstra o estado atual nem o histórico completo do remoto. |

## Dependências vulneráveis

| Dependência resolvida | Localização na árvore | Resultado npm | Condição e avaliação |
|---|---|---|---|
| `cross-spawn@7.0.6` | Dependência de desenvolvimento via `eslint@9.39.5` | Aviso crítico no pacote; correção disponível | Advisories atuais cobrem a versão resolvida e descrevem injeção de comandos no Windows quando aplicações passam argumentos não confiáveis a comandos batch por `cmd.exe`. A versão está na ferramenta de lint, não numa dependência direta de runtime; não foi encontrado uso direto em `src`/`scripts`. O impacto na aplicação publicada não foi demonstrado. A versão corrigida para o conjunto de advisories consultado é pelo menos `7.1.1`. ([advisory crítico](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [advisory com correção 7.1.1](https://github.com/advisories/GHSA-w3gc-668g-rf8f)) |
| `minimatch@11.0.8` | Dependência de desenvolvimento via `@typescript-eslint/typescript-estree`, selecionada pelo override em `package.json:33-36` | Aviso baixo; correção disponível | A versão está no intervalo vulnerável `11.0.6` a `11.0.9` para envenenamento de chave de cache do matcher. A versão corrigida indicada é `11.0.10`. O alcance observado é ferramenta de lint/análise; não foi encontrado uso direto no código do site. ([advisory minimatch](https://github.com/advisories/GHSA-3924-r96c-gp9w)) |

**Classificação:** A severidade do advisory de `cross-spawn` é crítica, mas o risco para o site em produção fica condicionado ao uso da ferramenta de desenvolvimento e aos argumentos passados em Windows. A correção deve ainda ser feita e validada no lockfile. O advisory `minimatch` tem severidade baixa e também deve ser resolvido na próxima atualização controlada das dependências.

## Findings

### SEC-004 — Credenciais em ficheiros de um ref de backup local

- **Categoria:** exposição de segredos / gestão do histórico.
- **Severidade:** Média; tratar como Alta se algum valor ainda estiver ativo ou se o ref tiver sido copiado/publicado.
- **Estado:** Presença de valores em formatos de credenciais confirmada no histórico local; validade e publicação remota não verificadas.
- **Confiança:** Alta quanto à presença dos formatos; baixa quanto à validade atual.
- **Localização:** commit `861f9be7`, alcançável pelo ref local `refs/codex/backups/phase0-dev-preclean-123761b0`; `.env.local` e `.next/dev/logs/next-development.log`.
- **Evidência redigida:** O `.env.local` histórico contém valores nos formatos associados a `SUPABASE_SERVICE_ROLE_KEY` e `TELEGRAM_BOT_TOKEN`. O log contém uma string JWT-formada que não correspondeu aos valores do `.env.local`; papel e validade desconhecidos. O commit não é alcançável por `main`, `dev`, `origin/main` ou `origin/dev` no clone atual. O remoto não foi consultado.
- **Causa:** Um ficheiro de ambiente e um log gerado foram incluídos num commit de backup local antes das regras de exclusão atuais.
- **Impacto/condição:** Quem tiver acesso ao ref/objetos Git pode obter as credenciais se ainda forem válidas. A chave de serviço pode ter privilégios elevados no Supabase; o token pode permitir controlar o bot. A string do log pode ser um token de sessão, mas isso não foi confirmado.
- **Recomendação:** Confirmar com o proprietário que a chave Supabase privilegiada e o token Telegram foram rodados/revogados; se não, fazê-lo imediatamente nos fornecedores e atualizar apenas os ambientes autorizados. Avaliar também a revogação de sessões associadas ao token do log. Se houver evidência de que o ref foi compartilhado, coordenar eventual limpeza do histórico e dos clones depois da rotação; apagar o ficheiro atual não elimina objetos Git antigos.
- **Validação segura proposta:** Confirmar estado de rotação diretamente nos fornecedores sem imprimir valores; consultar o histórico remoto e as permissões do repositório. Não publicar nem enviar o conteúdo dos blobs a um scanner.
- **Esforço/regressão:** Médio; a rotação e eventual reescrita do histórico podem exigir atualizar ambientes, clones e coordenação da equipa.

### SEC-005 — `cross-spawn` vulnerável na ferramenta de lint

- **Categoria:** cadeia de fornecimento / ambiente de desenvolvimento.
- **Severidade:** Média para este projeto; o advisory do pacote é crítico.
- **Estado:** Confirmado no lockfile e pela auditoria npm.
- **Confiança:** Alta.
- **Localização:** `package-lock.json` (`cross-spawn@7.0.6`); dependência transitiva de `eslint@9.39.5`.
- **Evidência:** `npm audit` encontrou advisories de comando/injeção de argumentos no Windows e reportou correção disponível. A dependência pertence a `devDependencies`; não há importação direta em `src` ou `scripts`.
- **Causa:** O lockfile resolve versão anterior à correção do conjunto de advisories.
- **Impacto/condição:** Execução de comandos potencialmente arbitrários em ambiente Windows caso a biblioteca seja chamada com argumentos não confiáveis nas formas descritas pelos advisories. Não foi demonstrado um caminho de dados do cliente até essa ferramenta.
- **Recomendação:** Atualizar a árvore transitiva para versão corrigida e confirmar o lockfile, mantendo a compatibilidade do ESLint. Rever alterações do lockfile antes de instalar/usar em CI.
- **Validação segura proposta:** Após autorização para correção, fazer atualização isolada em branch, inspecionar `npm audit` e correr build/lint em ambiente controlado.
- **Esforço/regressão:** Baixo a médio; mudança transitiva de ferramenta de desenvolvimento.

### SEC-006 — `minimatch` vulnerável apesar do override

- **Categoria:** cadeia de fornecimento / ambiente de desenvolvimento.
- **Severidade:** Baixa.
- **Estado:** Confirmado no lockfile e pela auditoria npm.
- **Confiança:** Alta.
- **Localização:** `package.json:33-36`; `package-lock.json` (`@typescript-eslint/typescript-estree/node_modules/minimatch@11.0.8`).
- **Evidência:** O override atual permite `^11.0.8`, mas o lockfile seleciona `11.0.8`, que está no intervalo vulnerável reportado. Correção disponível: `11.0.10`.
- **Causa:** O limite inferior do override permite versões ainda vulneráveis e o lockfile não foi atualizado para uma versão corrigida.
- **Impacto/condição:** O advisory descreve envenenamento da cache partilhada do matcher por opções `__proto__`; neste projeto, o pacote está na cadeia de análise/lint e não foi identificado uso direto no código do site.
- **Recomendação:** Atualizar o override e lockfile para versão corrigida compatível, sem atualizar dependências automaticamente durante esta auditoria.
- **Validação segura proposta:** Confirmar que todas as ocorrências resolvidas estão fora do intervalo vulnerável e executar verificações de build/lint depois da alteração autorizada.
- **Esforço/regressão:** Baixo.

### SEC-007 — `node_modules` está versionado

- **Categoria:** higiene de repositório / cadeia de fornecimento.
- **Severidade:** Baixa.
- **Estado:** Confirmado na árvore atual.
- **Confiança:** Alta.
- **Localização:** índice Git atual; `node_modules/**`; `.gitignore:3` já contém a regra de exclusão.
- **Evidência:** 11.754 ficheiros de dependências estão acompanhados pelo Git, ocupando cerca de 256 MB no diretório de trabalho. O tamanho total dos objetos empacotados do repositório local é cerca de 508 MiB e inclui todo o histórico, não apenas estas dependências.
- **Causa:** A árvore foi adicionada ao Git antes/apesar da regra de ignore; `.gitignore` não deixa de acompanhar arquivos já versionados.
- **Impacto:** Clones e operações Git ficam maiores; alterações a dependências podem criar diffs ruidosos e dificultar a revisão da origem das versões. A árvore versionada também não substitui `package-lock.json` nem uma instalação reprodutível.
- **Recomendação:** Deixar de acompanhar `node_modules` em commit futuro e manter o lockfile como fonte de resolução. Avaliar a limpeza do histórico separadamente; não reescrever histórico sem rotação de credenciais, cópia de segurança e coordenação de todos os clones.
- **Validação segura proposta:** Confirmar num clone limpo que `npm ci` recompõe a árvore só a partir de manifest/lockfile e que o diff Git já não contém dependências vendorizadas.
- **Esforço/regressão:** Baixo para deixar de acompanhar; alto se for decidido reescrever o histórico existente.

## Repositório, ambiente e pipeline

- `package.json` tem scripts `build`, `lint` e `test`, mas não fixa `packageManager` nem versões `engines`. O lockfile v3 está versionado.
- `.gitignore` exclui corretamente `.env*`, `.next`, `.vercel` e `node_modules`; a proteção de ambiente atual não corrige o histórico antigo.
- `.env.example` contém nomes de configuração (Supabase, Telegram, cron, SMTP e bypass local), com placeholders nos campos de segredo analisados. Não há `.npmrc`.
- Uma dependência transitiva declara `postinstall`. Nenhum script de instalação foi executado nesta fase; a legitimidade funcional do postinstall não foi auditada em profundidade.
- Não foram encontrados workflows GitHub. O `vercel.json` define apenas o cron de notificações. Proteção de branches, permissões de deploy, secret scanning, push protection e configuração do projeto Vercel permanecem `NOT VERIFIED`.
- A origem Git está configurada e os refs locais `origin/main`/`origin/dev` não incluem o commit de backup com segredos. O GitHub remoto não foi consultado.

## Resultado e limitações

**Resumo:** Foram registados quatro findings: credenciais em objetos de um ref de backup local, duas dependências de desenvolvimento afetadas por advisories atuais e `node_modules` versionado. A auditoria npm não reportou vulnerabilidades nas dependências de produção. A validade atual das credenciais e a publicação do ref no remoto continuam por confirmar.

**Ferramentas e modo:** inspeção local de manifests, lockfile, índice/histórico Git e ficheiros de configuração; pesquisas locais com resultados redigidos; `npm audit --package-lock-only` e `npm audit --package-lock-only --omit=dev` em 12-12-2026. Não foram usados scanners online de segredos, não foram instalados/atualizados pacotes e não foram executados testes.

**Ações que dependem do proprietário:** confirmar rotação/revogação da chave Supabase privilegiada e do token do Telegram; decidir se é necessário limpar o ref/histórico local; confirmar se o commit de backup alguma vez foi partilhado; autorizar uma atualização controlada dos dois pacotes; decidir a remoção futura de `node_modules` do Git; verificar configurações remotas de GitHub e Vercel.

**Próximo passo:** Fase 5 — autenticação, APIs e base de dados.
