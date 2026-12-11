# Fase 4 — Dependências e segredos

**Estado:** Por iniciar  
**Data:** A preencher  
**Commit analisado:** A preencher

## Objetivo

Rever a cadeia de fornecimento e a gestão de segredos no repositório, lockfile, histórico Git local e documentação. Fazer verificações localmente; nunca incluir valores detetados no relatório.

## Dependências

- Inventariar dependências diretas e transitivas a partir de `package.json` e lockfile.
- Consultar advisories atuais para versões realmente resolvidas; registar fonte, data e versão afetada.
- Distinguir vulnerabilidades confirmadas, intervalos potencialmente afetados e falsos positivos.
- Rever scripts de instalação e alterações inesperadas no lockfile.
- Não atualizar ou instalar dependências durante a auditoria.

## Segredos e histórico

- Verificar padrões de credenciais em arquivos acompanhados pelo Git e histórico local, usando saída redigida.
- Confirmar regras de `.gitignore`, presença de `.env.example` e exclusão dos arquivos reais de ambiente.
- Confirmar exposição de chaves privilegiadas apenas pelo nome/posição, sem imprimir valores.
- Registar se uma credencial real foi vista no histórico, no repositório remoto ou apenas em contexto externo; não presumir.
- Nunca enviar segredos para scanners online, paste sites ou serviços externos.
- Recomendar rotação ao proprietário se houver exposição; não alterar Vercel, GitHub ou fornecedores.

## Registo

| ID | Dependência/secret type | Fonte e versão/local | Evidência redigida | Estado | Impacto | Recomendação | Finding |
|---|---|---|---|---|---|---|---|
| A preencher | A preencher | A preencher | Sem valores de segredo | A preencher | A preencher | A preencher | A preencher |

## Critérios de saída

- Cobrir manifest, lockfile, arquivos de configuração e histórico Git acessível.
- Distinguir `.env.example` de arquivos de ambiente operacionais.
- Registar explicitamente que repositórios remotos/histórico inacessível são `NOT VERIFIED`.
- Sem alterações de versões, remoções ou reescrita de histórico.

## Resultado e limitações

**Resumo:** A preencher.  
**Ferramentas e modo de execução:** A preencher.  
**Secrets detetados (nomes e locais redigidos):** A preencher.  
**Findings:** A preencher.  
**Ações que dependem do proprietário:** A preencher.
