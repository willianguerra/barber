# Barber — sistema de gestão e agendamento para barbearia

Aplicação web para uma **única barbearia**: agendamento online pelo site,
painel administrativo, agenda, clientes, serviços, profissionais, pagamentos e
integrações com Google Agenda, email e WhatsApp.

Não é SaaS, não é multiempresa, não tem super admin. Cada instalação atende um
estabelecimento — e é isso que mantém o modelo de dados e as telas simples.

---

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 15 (App Router) · React 19 · TypeScript |
| Estilo | Tailwind CSS 4 · shadcn/ui · Radix UI |
| Banco | PostgreSQL · Prisma 6 |
| Autenticação | Auth.js (NextAuth 5) — credenciais + Google |
| Formulários | React Hook Form · Zod |
| Dados no cliente | SWR · Zustand |
| Gráficos | Recharts |
| Datas | date-fns |
| Uploads | Cloudinary |
| Email | Resend (via abstração `EmailProvider`) |
| WhatsApp | WhatsApp Cloud API (Meta) |

---

## Instalação

Requisitos: Node.js 20+, pnpm e um PostgreSQL acessível.

```bash
pnpm install
```

Copie o exemplo de variáveis e preencha:

```bash
cp .env.example .env
```

O mínimo para subir: `DATABASE_URL`, `NEXTAUTH_URL` e `NEXTAUTH_SECRET`.

```bash
openssl rand -base64 32
```

### Banco

```bash
pnpm db:generate
```

```bash
pnpm db:deploy
```

Em desenvolvimento, para criar uma migration nova a partir de mudanças no
schema:

```bash
pnpm db:migrate
```

### Primeiro administrador

O seed cria (ou promove) um usuário admin a partir de variáveis de ambiente —
nenhuma senha fica no código:

```bash
pnpm db:seed
```

Defina antes `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env`.

### Rodar

```bash
pnpm dev
```

O painel fica em `/admin/dashboard` e a página pública em `/`.

---

## Primeiros passos no painel

A ordem abaixo deixa o sistema pronto para receber agendamentos:

1. **Configurações → Empresa** — nome, contato, endereço, fuso horário.
2. **Configurações → Aparência** — logo, favicon, capa e cores.
3. **Configurações → Horários** — quando a barbearia abre.
4. **Configurações → Agenda** — intervalo entre horários, antecedência,
   cancelamento e o que aparece no fluxo público.
5. **Profissionais** — cadastre a equipe e a jornada de cada um.
6. **Serviços** — nome, duração, preço e quais profissionais executam.
7. **Configurações → Usuários** — defina quem é administrador, recepção ou
   profissional.

---

## Papéis e permissões

A autorização é por permissão, não por papel: as rotas perguntam
"pode fazer X?" (`requirePermissao`), nunca "é admin?". Esconder o botão no
front não protege nada — toda rota e server action revalida no servidor.

| Papel | Acesso |
| --- | --- |
| **Administrador** | Tudo, incluindo configurações, financeiro e usuários |
| **Recepção** | Clientes, agenda, agendamentos, pagamentos |
| **Profissional** | A própria agenda, os próprios atendimentos, bloqueio da própria agenda |
| **Cliente** | Área pública, os próprios agendamentos, cancelar/reagendar/avaliar |

O mapa completo está em [`src/lib/roles.ts`](src/lib/roles.ts).

---

## Temas e identidade visual

As cores da barbearia ficam no banco (`ConfiguracaoEmpresa`) como hex e são
convertidas para as CSS variables do shadcn (`--primary`, `--accent`, …) em
[`src/lib/theme.ts`](src/lib/theme.ts). O CSS gerado é injetado no `<head>` do
layout raiz, depois do `globals.css`, e por isso vence por cascata sem
`!important`.

Consequências práticas:

- Trocar a cor em **Configurações → Aparência** repinta painel, página pública
  e gráficos de uma vez.
- A cor do texto sobre cada cor é calculada por contraste (WCAG), então não dá
  para produzir um botão ilegível.
- Componentes e gráficos usam tokens do tema. **Não** use `bg-purple-600` onde
  cabe `bg-primary`.

Título, descrição, favicon e Open Graph também vêm da configuração da empresa.

---

## Disponibilidade de horários

O cálculo é feito **no servidor** ([`src/lib/disponibilidade.ts`](src/lib/disponibilidade.ts))
e considera, nesta ordem:

1. horário de funcionamento do estabelecimento;
2. jornada do profissional (a interseção com a do estabelecimento é estrutural,
   então ninguém consegue configurar um profissional com horário mais amplo que
   a barbearia);
3. duração do serviço **e** o intervalo de limpeza depois dele;
4. bloqueios do profissional e do estabelecimento (folga, férias, feriado);
5. agendamentos já existentes;
6. ocupações vindas do Google Agenda;
7. antecedência mínima e janela máxima futura.

Um horário só é oferecido se o atendimento **inteiro** couber na janela.

Antes de gravar, o servidor revalida tudo dentro da mesma transação
(`assertHorarioDentroDasRegras` + `assertAgendamentoSlotAvailable`). É isso que
impede dois clientes de levarem o mesmo horário e que um POST direto na API
contorne as regras da interface.

---

## Fluxo público de agendamento

`/agendar` conduz o cliente em quatro etapas: **serviço → profissional → data e
hora → revisão**. Só entram serviços ativos com pelo menos um profissional
habilitado — oferecer um serviço que ninguém executa levaria a um beco sem
saída na etapa seguinte.

Duas opções de **Configurações → Agenda** mudam o fluxo:

- **Qualquer profissional disponível** — a grade passa a mostrar a união dos
  horários de toda a equipe habilitada. Na gravação o sistema tenta os
  candidatos em ordem, dentro da transação: se o primeiro perder o horário
  nesse intervalo, o próximo é tentado, em vez de o cliente receber "ocupado"
  com a agenda ainda tendo vaga.
- **Agendamento sem login** — o visitante se identifica por nome e telefone.
  Um número já cadastrado reaproveita o registro existente (a comparação é só
  dos dígitos), então o histórico do cliente não se fragmenta em vários
  cadastros.

A página antiga por profissional (`/profissionais/[id]`) continua funcionando.

### Rotas públicas por link

| Rota | Para quê |
| --- | --- |
| `/agendamento/[id]?token=…` | Ver, cancelar ou remarcar sem login |
| `/agendamento/[id]/avaliar?token=…` | Avaliar o atendimento (link de uso único) |
| `/recuperar-senha` · `/redefinir-senha?token=…` | Redefinição de senha |

Os links carregam um token de 256 bits do qual o banco guarda **apenas o hash**.
Conhecer o `/agendamento/{uuid}` não dá acesso a nada, e vazar a tabela não
revela nenhum link.

---

## Integrações

Todas seguem a mesma regra: **sem credencial, a tela mostra "Não configurado"**.
Nada finge estar conectado, e o restante do sistema continua funcionando.

### Google Agenda

Credenciais **separadas** das do login social. Entrar no sistema com uma conta
Google não autoriza o calendário — são dois consentimentos diferentes, e o
cliente que só quer marcar um corte nunca vê um pedido de acesso à agenda dele.

```env
GOOGLE_CALENDAR_CLIENT_ID=
GOOGLE_CALENDAR_CLIENT_SECRET=
GOOGLE_CALENDAR_REDIRECT_URI=
INTEGRATION_ENCRYPTION_KEY=
```

Cada profissional conecta a própria conta em **Configurações → Integrações**.
Os tokens são criptografados com AES-256-GCM antes de ir para o banco.

Compromissos particulares do profissional bloqueiam horários via *free/busy*,
mas **não** viram agendamentos internos — o sistema segue sendo a fonte da
verdade dos atendimentos.

### Email (Resend)

```env
RESEND_API_KEY=
EMAIL_FROM="Barbearia <nao-responda@seudominio.com.br>"
```

O domínio remetente precisa estar verificado no Resend. O sistema fala com a
interface `EmailProvider` ([`src/lib/email/provider.ts`](src/lib/email/provider.ts)),
não com o SDK — trocar por SES ou SMTP é escrever outra implementação.

### WhatsApp

WhatsApp Business Platform (Cloud API oficial da Meta). **Não** usamos WhatsApp
Web, Puppeteer nem bibliotecas que simulam sessão.

```env
META_GRAPH_API_VERSION=v21.0
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
META_APP_SECRET=
```

Também é possível configurar pelo painel, e aí os tokens ficam criptografados
no banco. Segredos nunca são exibidos depois de salvos.

O webhook `/api/webhooks/whatsapp` recebe os status de entrega. O verify token
protege só o handshake inicial; os eventos são autenticados pela assinatura
`X-Hub-Signature-256`, conferida com `META_APP_SECRET`. **Sem essa variável o
webhook recusa todo POST** — aceitar eventos sem assinatura permitiria a
qualquer um que descobrisse a URL forjar status de entrega.

---

## Cron

Lembretes, retentativas de notificação e sincronização pendente do Google rodam
em `/api/cron/notifications`, protegida por `CRON_SECRET`.

```env
CRON_SECRET=
```

Na Vercel, adicione ao `vercel.json`:

```json
{
  "crons": [{ "path": "/api/cron/notifications", "schedule": "*/10 * * * *" }]
}
```

Fora da Vercel, chame por cron externo enviando o header:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://seu-dominio/api/cron/notifications
```

---

## Variáveis de ambiente

A lista completa e comentada está em [`.env.example`](.env.example).

| Variável | Obrigatória | Para quê |
| --- | --- | --- |
| `DATABASE_URL` | sim | Conexão PostgreSQL |
| `NEXTAUTH_URL` / `NEXTAUTH_SECRET` | sim | Sessões |
| `GOOGLE_CLIENT_ID` / `_SECRET` | não | Login com Google |
| `GOOGLE_CALENDAR_*` | não | Integração de agenda |
| `INTEGRATION_ENCRYPTION_KEY` | se usar integrações | Criptografia dos tokens |
| `RESEND_API_KEY` / `EMAIL_FROM` | não | Emails transacionais e recuperação de senha |
| `WHATSAPP_*` | não | Mensagens no WhatsApp |
| `META_APP_SECRET` | para receber status | Assinatura do webhook do WhatsApp |
| `CRON_SECRET` | para lembretes | Protege a rota de cron |
| `CLOUDINARY_*` | para uploads | Logo, fotos, capa |
| `UPSTASH_REDIS_REST_*` | não | Rate limit distribuído |

---

## Qualidade

```bash
pnpm typecheck
```

```bash
pnpm test
```

```bash
pnpm lint
```

```bash
pnpm build
```

Os testes cobrem a lógica pura — sobreposição de intervalos, interseção
expediente × jornada, permissões, contraste de cores, idempotência da fila,
agregação de horários e a assinatura do webhook. Nada ali toca banco, então
`pnpm test` roda sem infraestrutura.

---

## Deploy

1. Crie o banco e rode `pnpm db:deploy`.
2. Configure as variáveis de ambiente no provedor (Vercel → Settings →
   Environment Variables).
3. `NEXTAUTH_URL` precisa apontar para o domínio real de produção.
4. Configure o cron.
5. Rode o seed uma vez para criar o administrador inicial.

---

## Segurança

Leia [`SECURITY.md`](SECURITY.md). Em resumo:

- `.env` nunca é versionado; só `.env.example`.
- Tokens de integração são criptografados no banco e nunca voltam por API.
- Rate limit em login (por IP **e** por email), cadastro, agendamento público,
  consulta de horários, cancelamento, reagendamento, avaliação e recuperação de
  senha.
- Links de agendamento, avaliação e redefinição de senha são guardados como
  hash; o valor em claro só existe no email enviado.
- Recuperação de senha responde sempre a mesma mensagem, exista ou não a conta,
  para não virar um verificador de cadastro da clientela.
- Erros técnicos vão para o log do servidor; o cliente recebe mensagem
  genérica, sem stack trace nem detalhe de banco.
- O logger redige senhas, cookies e tokens automaticamente.
- Links de cancelamento usam token opaco com hash no banco — conhecer o UUID do
  agendamento não dá acesso a nada.
