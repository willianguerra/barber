# Estado do projeto

Documento de acompanhamento da transformação do sistema em produto de gestão e
agendamento para **uma única barbearia**. Descreve o que foi encontrado, o que
foi entregue e — com igual destaque — **o que ainda falta**.

---

## Auditoria inicial

### Crítico

**`.env` versionado com segredos reais.** O arquivo estava rastreado pelo Git
com `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `DATABASE_URL` (com senha) e
`CLOUDINARY_API_SECRET`. O `.gitignore` só cobria `.env*.local`.

### Bug de disponibilidade

O model `Disponibilidade` existia no schema mas **nunca era consultado**. Os
horários vinham de `generateDayTimeList()`, que gerava uma lista fixa de 09:00 a
21:00 a cada 45 minutos **no navegador**. Consequências:

- a duração do serviço era ignorada na montagem da grade — um corte de 60 min
  aparecia às 17:30 mesmo com a barbearia fechando às 18:00;
- `BloqueioAgenda` não filtrava a lista pública (folga não escondia horário);
- a checagem de ocupação comparava só o **horário de início**, então um
  atendimento em andamento não bloqueava o slot seguinte;
- não havia expediente do estabelecimento, antecedência mínima nem janela
  máxima futura.

### Herança do template

`features/products`, `features/kanban`, `features/profile`,
`constants/mock-api.ts`, `dados.ts` na raiz, rotas `/product`, `/kanban`,
`/profile`, `recentSalesData` com usuários fictícios (Olivia Martin, Jackson
Lee…), `package.json` chamado `next-shadcn-dashboard-starter`, README do
starter, "Acme Inc / Enterprise" na sidebar e itens de menu sem função
(Account, Billing, Notifications).

### Ausência de configuração

Não existia **nenhum** modelo de configuração da empresa. Estavam fixos no JSX:
telefone `(11) 99999-9999`, horários `09:00 - 21:00`, o texto "Sobre Nós", a
nota `5,0 (889 avaliações)` e um bloco "Em parceria com stack barber".

### O que já era bom (preservado e evoluído)

- `assertAgendamentoSlotAvailable` — teste de sobreposição em intervalo
  semi-aberto, correto, e rodando dentro da transação de criação.
- `buildAgendamentoData` — validava serviço/profissional/cliente ativos.
- Views de calendário em `src/calendar` (dia, semana, mês, ano, agenda).
- `auth-guards` e `client-serializers`.

---

## Entregue

### P0 — Segurança

- `.env` removido do controle de versão (arquivo local preservado).
- `.gitignore` cobrindo `.env` e `.env.*`, exceto `.env.example`.
- `.env.example` criado e comentado; `env.example.txt` removido.
- [`SECURITY.md`](../SECURITY.md) com a **lista de credenciais a rotacionar** —
  elas continuam no histórico do Git, e remover o arquivo não as invalida.
- Logger que redige senha, cookie e token automaticamente
  ([`src/lib/logger.ts`](../src/lib/logger.ts)).
- Rate limit com abstração de armazenamento (memória por padrão, Upstash
  Redis quando configurado).
- Criptografia AES-256-GCM para tokens de integração
  ([`src/lib/crypto.ts`](../src/lib/crypto.ts)).

### P1 — Limpeza do starter

Removidos: `features/products`, `features/kanban`, `features/profile`,
`constants/mock-api.ts`, `dados.ts`, rotas `/product`, `/kanban`, `/profile`,
`recentSalesData`, os gráficos de demonstração e os layouts vazios do template.
`next.config.js` ficou só com os hosts realmente usados (Cloudinary e a foto de
perfil do Google); o avatar padrão passou a ser servido de `/public`.

### P2/P3 — Configurações e identidade visual

`Configurações` com sete seções: Empresa, Aparência, Agenda, Horários,
Notificações, Integrações e Usuários.

O tema é montado a partir do banco: cores hex viram CSS variables do shadcn em
[`src/lib/theme.ts`](../src/lib/theme.ts), injetadas no `<head>`. A cor do texto
sobre cada cor é calculada por contraste (WCAG), então não dá para configurar um
botão ilegível. A tela de Aparência tem **prévia em tempo real** escopada em
`[data-tema-preview]`, para experimentar sem repintar o painel.

Upload de logo, logo reduzida, favicon, capa e imagem de fundo, com validação de
tipo e tamanho. Título, descrição, favicon e Open Graph passaram a vir da
configuração da empresa.

A logo é aplicada automaticamente na sidebar, na tela de login, na página
pública e nos emails. A tela de login deixou de exibir a marca "stack barber"
fixa e passou a montar cabeçalho, descrição e endereço a partir da configuração
(além de sair do índice de buscadores).

### P4 — Permissões

Quatro papéis (`ADMIN`, `RECEPCAO`, `PROFISSIONAL`, `CLIENTE`) com autorização
por **permissão**, não por papel: as rotas perguntam `requirePermissao('x')`.
O middleware é a primeira barreira; cada rota e server action revalida no
servidor. A sidebar filtra pelo papel, mas isso é conveniência — não é a
proteção.

### P5 — Clientes

Listagem com busca (nome, telefone, email), filtro de status, paginação e as
métricas por cliente (atendimentos, total gasto, último e próximo). As
estatísticas usam agregações por página, não uma consulta por linha — sem N+1.

Perfil do cliente com dados, histórico completo e estatísticas (total gasto,
ticket médio, cancelamentos, faltas). Cadastro e edição por diálogo, com
detecção de telefone duplicado que compara só os dígitos.

### P6 — Serviços

O módulo antigo tinha quatro defeitos que se repetiam também em Profissionais:

- **Editar criava duplicata** — o formulário sempre fazia `POST /api/servicos`;
  não existia rota de atualização, então salvar uma edição cadastrava um
  registro novo.
- **Excluir não fazia nada** — `onConfirm = async () => {}`, um corpo vazio: o
  modal confirmava e nenhuma ação acontecia.
- **Foto obrigatória sempre**, inclusive ao editar quem já tinha foto.
- **`redirect()` do servidor chamado no cliente**, dentro de um `finally`.

Além disso, a listagem filtrava `ativo: true` — desativar um serviço o fazia
sumir do painel, sem forma de reativá-lo — e o seletor de cor usava
`bg-${cor}-600`, classe dinâmica que o Tailwind não gera (as bolinhas ficavam
invisíveis).

O módulo foi reescrito com server actions (`criarServico`, `atualizarServico`,
`alternarServicoAtivo`, `criarCategoria`), todas com verificação de permissão e
auditoria. Campos novos: descrição, categoria, intervalo após o atendimento,
cor, ativo e **profissionais habilitados**. A listagem mostra ativos e
inativos, quantos atendimentos cada serviço já teve, e avisa quando um serviço
está sem profissional vinculado — situação em que ele não pode ser agendado.

Desativar substituiu excluir: agendamentos passados referenciam o serviço, e
apagá-lo quebraria histórico e financeiro. Desativar um serviço com
agendamentos futuros é bloqueado, com a contagem na mensagem.

### P7 — Profissionais

Mesma reescrita, com as mesmas correções. Campos novos: cargo, bio, cor,
comissão, ativo e serviços executados.

**A jornada semanal finalmente existe.** `Disponibilidade` estava no schema
desde o início mas nunca era preenchida nem lida; agora a página do
profissional tem a grade (vários intervalos por dia, para o almoço) e o motor
de disponibilidade a consome. Sem jornada própria, o profissional herda o
horário da barbearia — comportamento explicado na própria tela.

Folgas e férias por bloqueio, com tipo (horário, dia, período, férias) e
motivo. Criar um bloqueio sobre agendamentos existentes é barrado. Um
profissional pode bloquear a **própria** agenda; bloquear a de outra pessoa
exige permissão de gestão.

Página individual com atendimentos e faturamento do mês, **ocupação** (tempo
atendido sobre a jornada, em 30 dias), nota média, cancelamentos, faltas,
próximos atendimentos, serviços executados e últimas avaliações.

Um teste pegou um bug enquanto eu escrevia o schema: `z.coerce.number()`
converte `''` em `0`, então deixar a comissão em branco salvaria **0%** em vez
de "não definida". O campo passou a descartar o vazio antes da coerção.

Os `POST` de `/api/servicos` e `/api/funcionarios` foram removidos — mantê-los
seria deixar um caminho de gravação que ignora as regras novas. O de
funcionários era pior: vinculava **todos** os serviços ativos ao profissional
recém-criado, fazendo-o aparecer oferecendo serviços que não executa. Os `GET`
continuam, pois a agenda os consome.

Upload de foto de serviço e de profissional em `/api/uploads`, com validação de
tipo e tamanho e permissão resolvida pelo tipo de recurso.

### Motor de disponibilidade

Reescrito no servidor ([`src/lib/disponibilidade.ts`](../src/lib/disponibilidade.ts)),
considerando expediente, jornada do profissional, duração + intervalo de
limpeza, bloqueios (do profissional e do estabelecimento), agendamentos,
free/busy do Google, antecedência mínima e janela máxima.

A jornada do profissional é **intersectada** com o expediente da barbearia, o
que torna estrutural a regra "o profissional nunca tem horário mais amplo que o
estabelecimento".

Antes de gravar, `assertHorarioDentroDasRegras` + `assertAgendamentoSlotAvailable`
rodam na mesma transação. `generateDayTimeList` foi excluído; os três lugares que
o usavam (fluxo público e os dois diálogos da agenda administrativa) passaram a
consumir `/api/disponibilidade`. Com isso, `/api/funcionarios/ocupados` e a
action `getDayAgendamentos` ficaram sem uso e foram removidos — ambos devolviam
apenas horários de início, a lógica que causava o bug.

### P14 — Dashboard

Números fictícios removidos. Cards de faturamento (hoje/mês), agendamentos,
ticket médio, novos clientes, cancelamentos, faltas e pagamentos pendentes.
Gráficos de faturamento por dia, agendamentos por dia, serviços mais
realizados, faturamento por profissional e horários mais procurados, com filtro
de período. Painel de próximos atendimentos. Skeletons no lugar de
"Carregando...".

Os gráficos usam `hsl(var(--chart-N))` — trocar a cor da barbearia repinta tudo.

### P13 — Financeiro

Faturamento de hoje, do mês e do período; recebimentos; pendências;
distribuição por método, profissional e serviço; últimos recebimentos.

### P10/P11/P12 — Notificações, email, WhatsApp (infraestrutura)

Fila outbox (`NotificationJob`) com idempotência por `chaveUnica`, backoff
exponencial e reivindicação atômica de jobs — duas execuções simultâneas do cron
não geram mensagem duplicada.

Enfileiramento ligado ao ciclo de vida do agendamento (criar, reagendar,
cancelar, concluir), **sempre fora da transação principal**: nenhum agendamento
falha porque um provedor caiu.

- **Email**: abstração `EmailProvider` + `ResendEmailProvider` via API REST (sem
  SDK). Templates responsivos em HTML de tabela, com logo e cores da empresa.
- **WhatsApp**: cliente da Cloud API oficial da Meta, por template. Nada de
  WhatsApp Web ou Puppeteer.
- **Google Calendar**: OAuth por profissional, separado do login social; criação
  e remoção de eventos com `googleEventId`; status de sincronização
  (`PENDING`/`SYNCED`/`FAILED`) e reprocessamento pelo cron.

### P15 — Cron

`/api/cron/notifications`, protegida por `CRON_SECRET` com comparação em tempo
constante. Processa em lotes e reprocessa sincronizações pendentes.
`vercel.json` configurado a cada 10 minutos.

### Mensagens de erro que realmente chegam ao usuário

As server actions de agendamento (criar, reagendar, cancelar) **deixaram de
lançar exceções** para erros de domínio e passaram a devolver
`{ ok: false, erro }`. O motivo é concreto: o Next redige mensagens de exceção
de server action em produção, trocando-as por um texto genérico com digest — ou
seja, "Profissional já possui agendamento neste horário" nunca chegaria ao
cliente. Exceções continuam existindo para o que é de fato inesperado, e essas
devem mesmo virar mensagem genérica com o detalhe registrado no servidor.

As políticas de cancelamento e reagendamento (ligado/desligado e antecedência
mínima) passaram a ser aplicadas no servidor, valendo para o cliente e não para
quem atende no balcão.

### P20 — Link seguro

`TokenAgendamento` guarda apenas o **hash** do token. Conhecer
`/agendamento/{uuid}` não dá acesso a nada.

### P22 — Auditoria

`AuditLog` gravando criação, reagendamento, cancelamento, alterações de
configuração e mudanças de papel. Falha de auditoria nunca derruba a operação, e
os detalhes passam pelo mesmo sanitizador do logger.

### P25 — Banco

16 modelos novos/alterados em uma migration **puramente aditiva** (nenhuma
coluna removida, nenhum dado perdido). Sem qualquer conceito de tenant.

### P29 — Testes

84 testes cobrindo a lógica pura crítica: sobreposição de intervalos,
interseção expediente × jornada, matriz de permissões, conversão de cores e
contraste, idempotência da fila, normalização de telefone, a validação de
serviços, profissionais e jornada, a agregação de horários de vários
profissionais e a assinatura do webhook do WhatsApp.

---

## Segunda etapa — o que estava listado como pendente

Tudo que a tabela "Não implementado nesta etapa" listava foi fechado.

### Link seguro e avaliação

`/agendamento/[id]?token=…` finalmente existe: mostra o atendimento e permite
cancelar ou remarcar **sem login**, com as políticas da barbearia aplicadas no
servidor. Pelo link o cliente só muda o horário — trocar de serviço ou de
profissional mudaria preço e duração, o que é um agendamento novo.

`/agendamento/[id]/avaliar` recebe nota e comentário. O token de avaliação é de
**uso único**: sem isso, quem tivesse o link poderia reescrever a nota do
profissional quantas vezes quisesse.

### Ações do atendimento

Confirmar, concluir, marcar falta e receber pagamento, com permissão e
auditoria, direto no diálogo da agenda. Concluir dispara o convite de avaliação
e **cancela os lembretes pendentes** — um atendimento já feito não pode gerar
"seu horário é daqui a 2 h".

A agenda passou a listar também concluídos e faltas (só cancelados saem da
grade): era preciso, senão o cartão sumia no instante em que a recepção clicava
"Concluir", antes de registrar o pagamento.

### Google Agenda e WhatsApp

O botão "Conectar" leva a algum lugar: `/conectar` e `/callback` implementados
com `state` aleatório em cookie httpOnly, comparado em tempo constante — sem
isso, dá para induzir o navegador de um admin a conectar a agenda **do
atacante** ao profissional. Os tokens são gravados criptografados.

O webhook do WhatsApp recebe `sent`, `delivered`, `read` e `failed`. A
autenticação do `POST` é a assinatura `X-Hub-Signature-256`, não o verify token
(que só vale para o handshake). Sem `META_APP_SECRET`, o webhook **recusa** os
POSTs em vez de aceitar eventos que qualquer um poderia forjar.

### Fluxo público em etapas

`/agendar`: serviço → profissional → data e hora → revisão. O fluxo antigo
começava pelo profissional, o que obrigava o cliente a saber de antemão quem
faz o quê. O anterior continua funcionando; este é a porta principal.

**"Qualquer profissional disponível"** deixou de ser uma opção sem efeito: a
grade agrega os horários de toda a equipe habilitada e, na hora de gravar, o
sistema tenta os candidatos em ordem dentro da transação. Se o primeiro perder
o horário entre a consulta e a gravação, o próximo é tentado — em vez de o
cliente receber "ocupado" com a agenda ainda tendo vaga.

**Agendamento como visitante**: sem login, identificado por telefone. Número já
cadastrado reaproveita o registro (comparando só os dígitos), então o histórico
do cliente não se fragmenta.

### Recuperação de senha

Pedido em `/recuperar-senha`, redefinição em `/redefinir-senha?token=…`. Duas
decisões moldam o fluxo: a resposta é **sempre a mesma**, exista ou não a conta
(caso contrário a tela vira um verificador de cadastro da clientela), e a
página de redefinição **não valida o token ao carregar** — validar ali criaria
um oráculo para descobrir tokens válidos sem enviar nada.

### Categorias e ordenação

Categorias agora podem ser renomeadas e excluídas. A exclusão é bloqueada
enquanto houver serviço dentro: a relação é `onDelete: SetNull`, então apagar
funcionaria — e desagruparia todos os serviços em silêncio.

O campo `ordem` ganhou interface: diálogo de arrastar-e-soltar em Serviços e em
Profissionais, com suporte a teclado. A ordem só é gravada ao confirmar.

### Rate limit

Aplicado onde faltava. Login usa **duas contagens independentes** — por IP
(contém varredura de contas) e por email (contém força bruta distribuída contra
uma conta) — e roda antes do bcrypt. Cadastro é limitado antes de ler o corpo,
já que faz upload e hash. Cancelamento, reagendamento e agendamento público são
limitados por usuário, e só para o cliente: a recepção marca vários horários
seguidos e não pode esbarrar num contador feito para conter abuso.

---

## Defeitos encontrados na verificação

Achados ao revisar o que já estava entregue, não relatados antes:

| Defeito | Efeito | Correção |
| --- | --- | --- |
| `format(data, 'hh:mm')` em `agendamento-item.tsx` | Relógio de 12 h sem AM/PM: um horário das **14:00 aparecia como "02:00"** para o cliente | Trocado por `HH:mm` |
| `metadata` do layout `(barber)` | Sobrescrevia título e favicon vindos de Configurações → Empresa pelo literal `'testeeeeee'` | Bloco removido; o layout raiz volta a mandar |
| `onSubmit` comentado em `edit-event-dialog.tsx` | Trocar cliente, profissional ou serviço na edição da agenda **não tinha efeito**: o componente que grava recebia os valores originais do evento | Passa os valores selecionados; textos do diálogo traduzidos |
| `AlertModal` | Diálogo de confirmação em inglês (`"Are you sure?"`), resquício do template | Traduzido e com texto configurável |

---

## Arquitetura

```
src/
  app/
    (barber)/          fluxo público
    admin/dashboard/   painel
    api/               rotas HTTP
  features/            módulos por domínio (schemas, actions, components)
  lib/                 regras de negócio e integrações
    disponibilidade.ts motor de horários
    agendamentos.ts    validação e conflito
    roles.ts           permissões
    theme.ts           cores → CSS variables
    crypto.ts          criptografia e tokens
    google/            OAuth, sync, free/busy
    email/             provider e templates
    whatsapp/          config e cliente
    notificacoes/      fila e processador
  calendar/            views de agenda
```

---

## Como configurar

Consulte o [README](../README.md) e o
[guia de integrações](INTEGRACOES.md).

---

## Resultado das verificações

| Verificação | Comando | Resultado |
| --- | --- | --- |
| Tipos | `pnpm typecheck` | Sem erros |
| Testes | `pnpm test` | 84 passando (7 arquivos) |
| Build | `pnpm build` | Sucesso |
| Migration | `prisma migrate deploy` | Aplicada |

A segunda etapa **não precisou de migration nova**: o schema já previa
`TokenAgendamento`, `PasswordResetToken`, `Avaliacao` e o campo `ordem`.

---

## Pendências

### Ação obrigatória sua

**Rotacionar as credenciais** listadas em [`SECURITY.md`](../SECURITY.md). Elas
permanecem no histórico do Git.

### Dependem de credenciais externas

Infraestrutura pronta; falta conectar (as telas mostram "Não configurado"):

- Google Cloud → credenciais OAuth de Calendar.
- Resend → domínio verificado e API key.
- Meta → app WhatsApp Business, token permanente e **templates aprovados**
  (sem template aprovado, a Meta recusa mensagens fora da janela de 24 h).

### Backlog anterior — encerrado

A tabela "Não implementado nesta etapa" tinha doze linhas. Todas foram
fechadas:

| Item | Onde está agora |
| --- | --- |
| Rota `/agendamento/[id]` | `src/app/agendamento/[id]/page.tsx` |
| Callback OAuth do Google | `src/app/api/integracoes/google-calendar/{conectar,callback}` |
| Webhook do WhatsApp | `src/app/api/webhooks/whatsapp/route.ts` |
| Fluxo público em etapas | `src/app/(barber)/agendar/page.tsx` |
| "Qualquer profissional disponível" | `calcularSlotsQualquerProfissional` + escolha na gravação |
| Agendamento como visitante | `criarAgendamentoPublico`, dedupe por telefone |
| Ações no agendamento | `src/features/agendamentos/acoes-admin.ts` |
| Reordenar serviços e profissionais | `src/components/reordenar-dialog.tsx` |
| Editar e excluir categorias | `atualizarCategoria` / `removerCategoria` |
| Recuperação de senha | `/recuperar-senha` e `/redefinir-senha` |
| Avaliações | `/agendamento/[id]/avaliar` |
| Rate limit aplicado | Login, cadastro, cancelamento, reagendamento, agendamento e avaliação |

### O que ainda não existe

Nada disso foi pedido até aqui; fica registrado para não parecer esquecimento:

| Item | Observação |
| --- | --- |
| Testes de integração ponta a ponta | A cobertura é de lógica pura. Os caminhos que tocam banco (token, OAuth, webhook) foram verificados por tipo e build, não por teste automatizado |
| Painel de notificações enviadas | `NotificationJob` e `NotificationLog` guardam tudo, inclusive o status vindo do webhook, mas não há tela que mostre |
| Tela de auditoria | `AuditLog` grava e a permissão `auditoria.ver` existe; a tela não |
| Reordenar categorias | Serviços e profissionais têm arrastar-e-soltar; categorias têm o campo `ordem` mas ainda não a interface |
| Cancelar/reagendar em lote | Uma ação por vez |
