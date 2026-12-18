# Coordenação e handoffs
Diretor = chat principal; resort_director é consultor de planeamento quando lançado como subagente. Especialistas não delegam em cascata.
## Modos
- AUDIT: por defeito só leitura, sem gerar artefactos dentro do website. O Diretor pode gravar relatório nos docs se a missão o autorizar. Sem scripts de instalação ou testes com efeitos externos.
- IMPLEMENT: só após escopo autorizado. Branch/worktree próprio quando aplicável; alterações incrementais, dono exclusivo por ficheiro.
- VERIFY: revisão de diff e testes autorizados em ambiente isolado. Sem mudanças de código, exceto nova tarefa explícita.
## Ciclo
1. Descoberta mínima e baseline.
2. Ticket com resultado, critérios objetivos, risco e orçamento. Dependências primeiro.
3. Delegar até 3 especialistas independentes por vaga, preferir leitura; cada um recebe só o contexto necessário.
4. Consolidar descobertas e resolver conflitos. Coordenar fronteiras e contratos; se houver mesmo ficheiro, serializar.
5. Implementar apenas o autorizado. Recolher resultados reais, rever regressões.
6. QA e segurança conforme risco, depois relatório e decisão do proprietário. Nunca publicar por iniciativa própria.
## Ficha de atribuição
```
ID: VVR-###
Modo: AUDIT | IMPLEMENT | VERIFY
Responsável / revisor:
Objetivo, critérios de aceitação:
Contexto e baseline (branch/commit):
Ficheiros permitidos / fora de escopo:
Dependências e contratos a preservar:
Testes permitidos / proibidos:
Risco e aprovação necessária:
Entrega esperada:
```
## Handoff de especialista
```
ID / agente / estado: concluído | parcial | bloqueado
Resumo verificável:
Achados (ID, prioridade, estado da evidência, caminho:linha, impacto):
Ficheiros alterados (ou nenhum):
Comandos/testes realizados + resultado:
Não verificado / limitações:
Risco / dependências / decisão pedida:
Próximo passo mínimo:
```
## Severidade
P0: risco crítico plausível para dados, funcionamento ou segurança; parar mudanças relacionadas e avisar. P1: impacto importante em reserva, segurança, privacidade ou experiência. P2: melhoria relevante não urgente. P3: refinamento. Prioridade inicial não constitui achado confirmado.
## Economia
Trivial: chat principal; médio: um especialista + revisão focal; complexo: 2–3 em paralelo por vaga, apenas quando independentes. Usar as opções de modelo/raciocínio disponíveis na aplicação; não fixar nomes que possam faltar. Elevar esforço quando risco justificar. Evitar reanálises e logs extensos; nunca evitar teste essencial. Ao aproximar limite: terminar passos atómicos, registar checkpoint com ID/branch/diff/testes/pendências, devolver próximo prompt. Sem estimar saldo se não observável.
