# Villa Val Rosa Resort: especificação atualizada (v6)

Estado: **Fase 2 implementada** (inglês, Kz, tarifário real, contactos e mapa; reservas apenas visual). Decisões finais registadas: 24 h com entrada às 12:30 e saída às 12:00 (nome "24 horas" mantido), morada "Zango 2", WhatsApp no mesmo número e notificações para o mesmo email.
Incorpora as respostas às perguntas da v2 e da v3, o logótipo oficial e os dados de contacto. Substitui as secções "Quartos", "Sistema de reservas" e "Modelo da base de dados" da proposta inicial.

## 1. Dados comerciais confirmados

**Quartos:** 2 quartos inicialmente, cada um com capacidade máxima de **2 pessoas**. O painel de administração permite adicionar mais quartos, sem alterar código.

**Tarifário** (kwanza angolano, Kz, sem cêntimos; preço **por quarto**, igual para 1 ou 2 hóspedes):

| Modalidade | Preço | Entrada | Saída | Inclui |
|---|---|---|---|---|
| Estadia noturna | 20.000 Kz | 22:00 | 08:00 (dia seguinte) | |
| Estadia de 24 horas | 25.000 Kz | 12:30 | 12:00 (dia seguinte) | Pequeno-almoço |
| Estadia de 2 horas | 8.000 Kz | Qualquer hora do dia (o cliente escolhe) | Início + 2 horas | |

A entrada da estadia de 24 horas passou para as 12:30, para caber a limpeza de 30 minutos entre duas estadias seguidas. A estadia dura, na prática, 23 h 30 min. O nome comercial "24 horas" mantém-se (confirmado).

**Regras operacionais confirmadas:**

| Regra | Valor |
|---|---|
| Limpeza entre estadias | 30 minutos |
| Expiração dos pedidos pendentes | 24 horas (nunca depois do início da estadia) |
| Antecedência mínima | 24 horas antes do início da estadia |
| Vários períodos num pedido | Permitido, **sem limite** de duração |
| Modalidades disponíveis em todos os quartos | Sim |

**Contactos e localização:**

| Dado | Valor |
|---|---|
| Morada | Zona Industrial do Zango 2, Luanda, Angola |
| Plus code | XC78+W8. Coordenadas derivadas: -9.03519, 13.41581 (a confirmar no mapa) |
| Telefone e WhatsApp da equipa | +244 936 872 009 (o mesmo número tem WhatsApp) |
| Email | resortvillavalrosa.vt@gmail.com |

Todos estes valores são configuração (`resort_settings`, `stay_modes`, `rooms`), editáveis no painel. Não ficam no código.

## 2. Informação ainda NÃO fornecida (não será inventada)

- **Passo dos horários da estadia de 2 horas** (de minuto a minuto, de hora a hora ou de meia em meia hora): ver pendências.
- Comodidades, descrições, fotografias e nomes definitivos dos quartos ("Quarto 1" e "Quarto 2" são provisórios).

## 3. O que muda face à v3

| Tema | v3 | v4 |
|---|---|---|
| Entrada da 24 h | 12:00 | **12:30** (resolve o conflito com a limpeza) |
| Antecedência | A confirmar | **24 h antes do início** |
| Máximo por pedido | 7 dias | **Sem limite de duração** (removido) |
| 2 horas | Horário a definir | **Qualquer hora do dia**; o cliente escolhe a hora de entrada |
| Logótipo | Espaço reservado | **Logótipo oficial** recebido (PNG com fundo transparente, 1583×993 px) |
| Contactos | Por confirmar | Morada, plus code, telefone e email recebidos |

## 4. Regras de negócio

**4.1 Intervalos reais.** Cada pedido ocupa um intervalo `[início, fim)` num quarto, em fuso `Africa/Luanda` (UTC+1, sem hora de verão). Com `N` períodos (`units`):
- Noturna: da data escolhida às 22:00 até `N` dias depois às 08:00.
- 24 horas: da data escolhida às 12:30 até `N` dias depois às 12:00.
- 2 horas: da hora escolhida (qualquer hora do dia) até início + `2N` horas, podendo atravessar a meia-noite.
- Num pedido de vários períodos, o quarto fica reservado sem interrupção, mesmo durante o dia entre duas noites.

**4.2 Limpeza e sobreposição.** O quarto fica ocupado de `início` até `fim + 30 min`. A base de dados impede dois pedidos `pendente` ou `confirmado` sobrepostos no mesmo quarto (restrição de exclusão), mesmo com pedidos simultâneos. Bloqueios manuais também impedem reservas. Consequências, no mesmo quarto:
- Noturna termina às 08:00; o quarto volta a estar livre às 08:30.
- 24 h termina às 12:00; o quarto volta a estar livre às 12:30, a hora de entrada da 24 h seguinte. **Duas 24 h seguidas já são compatíveis.**
- Entre as 08:30 e as 12:30 de um dia sem outra estadia, e depois de uma 24 h, fica livre até às 22:00 para uma noturna.
- Antes de uma noturna às 22:00, uma estadia de 2 horas tem de acabar às 21:30.

**4.3 Capacidade.** Um quarto só aparece se `max_guests` for igual ou superior ao número de hóspedes. Com a capacidade atual, o formulário aceita 1 ou 2 hóspedes. Um quarto novo sem capacidade definida não pode ser ativado para reservas.

**4.4 Estadia de 2 horas.** Pode ser marcada a **qualquer hora do dia**: a janela é o dia inteiro (00:00 a 24:00). O cliente escolhe a data e a hora de entrada, e o sistema só mostra os quartos livres durante as 2 horas e a limpeza de 30 minutos. O passo entre horários (`slot_step_minutes`) é configurável. O modo `admin_assigns` continua como alternativa.

**4.5 Antecedência mínima.** `min_notice_minutes = 1440`. A estadia só pode começar 24 horas ou mais depois do pedido, e o sistema não mostra horários que não o cumpram.

**4.6 Pedidos pendentes.** Continuam sujeitos a confirmação manual. Um pedido pendente bloqueia o quarto até `hold_expires_at` (criação + 24 h, nunca depois do início). Como a base de dados não consegue avaliar "agora" numa restrição, `create_booking_request` expira primeiro os pedidos caducados desse quarto, na mesma transação, e só depois insere. Uma tarefa agendada limpa os restantes.

**4.7 Preços.** Total = preço da modalidade × `units`. O pedido guarda uma cópia do preço e dos horários (`price_kz`, `stay_snapshot`). Alterar o tarifário depois não afeta pedidos existentes.

**4.8 Formato de preços.** Inteiros em Kz, formatados por uma função única: português `20.000 Kz`, inglês `20,000 Kz`. Não se usa o estilo `currency` do `Intl`, porque o símbolo de AOA varia consoante o idioma.

## 5. Modelo de dados

**`stay_modes`** (modalidades)
| Campo | Tipo | Notas |
|---|---|---|
| id, slug | uuid, text | slugs iniciais: `noturna`, `24h`, `2h` |
| name, description | jsonb | `{"pt": "...", "en": "..."}` |
| inclusions | jsonb | `{"pt": [...], "en": [...]}`, ex.: pequeno-almoço |
| kind | enum | `fixed_window` ou `flexible_slot` |
| price_kz | integer | ≥ 0; preço por quarto e por período |
| check_in_time, check_out_time | time | só `fixed_window` (22:00/08:00 e 12:30/12:00) |
| end_day_offset | smallint | 1 nas duas modalidades fixas |
| duration_minutes | integer | só `flexible_slot` (120) |
| slot_mode | enum | `client_picks` (previsto) ou `admin_assigns` |
| slot_window_start/end, slot_step_minutes | time/time/integer | 00:00 a 24:00 (dia inteiro); passo a confirmar |
| bookable_online | boolean | `true` nas três modalidades |
| is_active, sort_order, created_at, updated_at | | |

**`rooms`**: id, slug, name (jsonb), description (jsonb), **max_guests (integer, ≥ 1)**, amenities (jsonb, vazio), is_active, sort_order.
Dados iniciais: "Quarto 1" e "Quarto 2", `max_guests = 2`, ambos ativos.

**`room_images`**, **`gallery_images`**, **`menu_items`**, **`promotions`**: como na versão anterior, com textos em jsonb pt/en.

**`resort_settings`** (linha única):
| Campo | Valor inicial |
|---|---|
| timezone, currency | `Africa/Luanda`, `AOA` |
| address | Zona Industrial do Zango 2, Luanda, Angola |
| plus_code, map_lat, map_lng | XC78+W8, -9.03519, 13.41581 (a confirmar no mapa) |
| phone | +244936872009 |
| whatsapp | +244936872009 |
| email, admin_notification_email | resortvillavalrosa.vt@gmail.com |
| pending_hold_hours | 24 |
| turnaround_buffer_minutes | 30 |
| min_notice_minutes | 1440 |

**`bookings`**
| Campo | Notas |
|---|---|
| id, public_token | token para consulta do estado pelo cliente |
| room_id | NULL só em pedidos de 2 h `admin_assigns` ainda não atribuídos |
| stay_mode_id, requested_date, units | `units` ≥ 1 |
| starts_at, ends_at (timestamptz) | NULL só enquanto não atribuídos |
| occupied_during (tstzrange) | `[starts_at, ends_at + limpeza)`, calculado na função |
| guests | 1 até `max_guests` do quarto |
| guest_name, guest_phone, guest_email, notes | |
| price_kz, stay_snapshot | total e cópia da modalidade no momento do pedido |
| status | `pending`, `confirmed`, `rejected`, `cancelled`, `expired` |
| hold_expires_at, created_at, updated_at | |

Restrições:
- `EXCLUDE USING gist (room_id WITH =, occupied_during WITH &&) WHERE (status IN ('pending','confirmed'))`
- `CHECK (ends_at > starts_at)`, `(starts_at IS NULL) = (ends_at IS NULL)` e `units >= 1`
- `CHECK (status <> 'confirmed' OR (room_id IS NOT NULL AND starts_at IS NOT NULL))`
- Os valores `NULL` não entram na exclusão, por isso pedidos por atribuir não bloqueiam quartos.

**`room_blocks`**: room_id, starts_at, ends_at (timestamptz), reason, created_by. Um bloqueio de dia inteiro vai das 00:00 às 24:00 locais. A não sobreposição com reservas é garantida por trigger, com bloqueio da linha do quarto (`FOR UPDATE`) para evitar condições de corrida.

**`booking_status_history`**, **`profiles`**: como antes.

**Funções SQL:**
- `get_stay_availability(stay_mode_id, date, units, guests)`: por quarto ativo e com capacidade suficiente, indica se está livre (fixas) ou devolve os horários livres (2 h).
- `create_booking_request(...)`: valida antecedência, capacidade, `units`, calcula o intervalo, guarda a cópia do preço e insere. Um conflito devolve um erro traduzido.
- `confirm_booking(id, room_id?, starts_at?)`.
- `expire_pending_bookings()`.

**RLS:** igual ao desenho anterior. Leitura pública apenas de `stay_modes` e `rooms` ativos e do conteúdo público. `bookings`, `room_blocks` e histórico sem acesso anónimo. Escrita só para `admin` (e `staff`, nas reservas).

## 6. Fluxo de reserva

1. O cliente escolhe a **modalidade**, a **data**, os **períodos** (até 7 dias) e os **hóspedes** (1 ou 2). Na estadia de 2 horas, escolhe também a hora de entrada.
2. O sistema consulta a disponibilidade real dos quartos para o intervalo completo, com limpeza.
3. Mostra os quartos livres para o intervalo escolhido, com a limpeza incluída.
4. O cliente escolhe o quarto e preenche nome, telefone, email e observações.
5. O sistema mostra o total em Kz e cria o pedido com o estado "Pendente de confirmação" (24 h).
6. O administrador recebe a notificação, confirma ou rejeita.
7. O cliente recebe o estado por email e na página de estado. Sem pagamentos online.

## 7. Painel de administração (acrescenta)

- **Modalidades:** criar, editar, ativar e desativar; nome e descrição (pt/en), preço, horários, duração, inclusões, janela e passo das 2 horas.
- **Quartos:** criar e editar (nome, descrição, capacidade, fotografias, estado).
- **Definições:** limpeza, antecedência mínima, expiração dos pedidos, contactos e localização.
- **Reservas:** confirmar ou rejeitar; bloquear intervalos de data e hora.
- Alterações de preço não afetam pedidos já criados.

## 8. Logótipo e identidade visual

- Ficheiro: `Logótipo_Dourado_Villa_Valrosa_Resort_com_Rosa.png`, 1583×993 px, fundo transparente. Usado **sem alterações** (sem recolorir, recortar ou redimensionar o original).
- Destino no projeto: `public/brand/logo.png`, referenciado em `site.logoSrc`. O nome do ficheiro será simplificado, sem alterar a imagem.
- O logótipo tem dourado/castanho e rosa. A paleta do site (marfim, areia, dourado discreto) mantém-se, e o rosa do logótipo não é replicado noutros elementos.
- É um logótipo grande e horizontal. No cabeçalho fixo usa-se em altura reduzida, e o tamanho integral fica para a página inicial e o rodapé. Um SVG ou uma versão compacta ajudaria, mas não é obrigatório.

## 9. Impacto no plano de fases

- **Fase 2:** inglês completo (dicionário, seletor de idioma, `hreflang`); formatador de Kz; logótipo, contactos e mapa reais; página Quartos com os 2 quartos (capacidade 2) e o tarifário real; formulário visual com modalidade, data, períodos e hóspedes. Os valores vêm de um ficheiro provisório, a substituir pela base de dados.
- **Fase 3:** migrações com `stay_modes`, `rooms`, `bookings` (intervalos, `units`, limpeza) e dados iniciais; autenticação.
- **Fase 4:** disponibilidade por intervalos, antecedência, duração máxima e expiração.
- **Fase 5:** administração de modalidades, quartos e definições.
- **Fase 6:** testes de concorrência, limpeza de 30 min, vários períodos, fuso horário, RLS e publicação.

## 10. Decisões confirmadas e pendências

Confirmado: 24 h das 12:30 às 12:00 com o nome "24 horas"; morada em Zango 2; o número da equipa tem WhatsApp; o email serve também para notificações; os nomes em inglês dos quartos e das modalidades são editáveis mais tarde no painel.

Pendências:
1. Passo dos horários da estadia de 2 horas: qualquer minuto, hora a hora ou meia em meia hora?
2. Logótipo e fotografias da piscina e dos quartos: já na pasta `public` e ligados ao site.
3. Associar as 2 fotografias de quarto ao Quarto 1 ou ao Quarto 2 (ou confirmar que são o mesmo quarto); fotografias do bar e do restaurante; textos oficiais do resort, da piscina, do bar e do restaurante.
4. Confirmar o ponto no mapa (coordenadas derivadas do plus code).
5. Rotas em inglês: mantêm os nomes portugueses (`/en/quartos`), como está implementado.
