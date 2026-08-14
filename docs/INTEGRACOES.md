# Guia de integrações

Todas as integrações são opcionais. Sem credencial, a tela de
**Configurações → Integrações** mostra "Não configurado" e o resto do sistema
segue funcionando normalmente — nada finge estar conectado.

---

## Chave de criptografia

Obrigatória antes de conectar **qualquer** integração. É ela que protege os
tokens guardados no banco (AES-256-GCM).

```bash
openssl rand -base64 32
```

```env
INTEGRATION_ENCRYPTION_KEY="<resultado do comando acima>"
```

> Trocar essa chave invalida os tokens já salvos. Os profissionais precisarão
> reconectar o Google Agenda.

---

## Google Agenda

### Por que credenciais separadas do login

Entrar no sistema com a conta Google e autorizar o calendário são **dois
consentimentos diferentes**. Se usássemos o mesmo client, todo cliente que
fizesse login veria um pedido de acesso à agenda pessoal dele — invasivo e
desnecessário, já que quem precisa de calendário é o profissional.

Por isso existem dois conjuntos de variáveis:

- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — login social, escopos
  `openid email profile`.
- `GOOGLE_CALENDAR_CLIENT_ID` / `GOOGLE_CALENDAR_CLIENT_SECRET` — integração de
  agenda, escopos de calendar.

Podem ser o mesmo projeto no Google Cloud, mas devem ser clients OAuth
distintos.

### Passo a passo

1. [Google Cloud Console](https://console.cloud.google.com/) → crie ou escolha
   um projeto.
2. **APIs & Services → Library** → habilite a **Google Calendar API**.
3. **APIs & Services → OAuth consent screen** → configure a tela de
   consentimento. Enquanto estiver em "Testing", só contas listadas em "Test
   users" conseguem conectar.
4. **Credentials → Create credentials → OAuth client ID → Web application**.
5. Em **Authorized redirect URIs**, adicione exatamente:
   - `http://localhost:3000/api/integracoes/google-calendar/callback` (dev)
   - `https://SEU-DOMINIO/api/integracoes/google-calendar/callback` (produção)
6. Copie o client ID e o secret para o `.env`:

```env
GOOGLE_CALENDAR_CLIENT_ID=""
GOOGLE_CALENDAR_CLIENT_SECRET=""
GOOGLE_CALENDAR_REDIRECT_URI="https://SEU-DOMINIO/api/integracoes/google-calendar/callback"
```

7. Reinicie a aplicação e vá em **Configurações → Integrações → Google Agenda**.
   Cada profissional conecta a própria conta pelo botão "Conectar".

### Como funciona

- O sistema é a fonte da verdade dos atendimentos.
- Ao criar um agendamento: grava no banco → cria o evento na agenda do
  profissional → guarda o `googleEventId`.
- Ao reagendar: atualiza o evento. Ao cancelar: remove.
- Ao trocar o profissional: remove da agenda antiga e cria na nova.
- Compromissos particulares do profissional bloqueiam horários via *free/busy*,
  mas **não** são importados como agendamentos.

### Se o Google estiver fora do ar

O agendamento interno **nunca** falha por causa disso. O registro fica com
`googleSyncStatus = PENDING` ou `FAILED`, o erro é gravado e o cron tenta de
novo. A agenda também exibe um botão para forçar nova tentativa.

Free/busy degrada de forma diferente: se a consulta falhar, devolvemos lista
vazia de ocupações. A barbearia continua vendendo horários (com risco raro de
conflito) em vez de a agenda inteira ficar indisponível.

---

## Email — Resend

1. Crie conta em [resend.com](https://resend.com).
2. **Domains** → adicione seu domínio e configure os registros DNS (SPF/DKIM).
   Sem domínio verificado, os envios falham ou caem em spam.
3. **API Keys** → crie uma chave com permissão de envio.

```env
RESEND_API_KEY="re_..."
EMAIL_FROM="Barbearia <nao-responda@seudominio.com.br>"
```

O endereço em `EMAIL_FROM` precisa pertencer ao domínio verificado.

Ative os avisos desejados em **Configurações → Notificações**.

### Trocar de provedor

O sistema fala com a interface `EmailProvider`
(`src/lib/email/provider.ts`), não com o SDK do Resend. Para usar SES, Postmark
ou SMTP, implemente a interface e devolva a nova instância em
`obterEmailProvider()`. Nada mais muda.

---

## WhatsApp — Cloud API

Usamos a **WhatsApp Business Platform** oficial da Meta. Não usamos WhatsApp
Web, Puppeteer, nem bibliotecas que simulam sessão do WhatsApp Web — essas
abordagens violam os termos de uso e derrubam o número.

### Passo a passo

1. [Meta for Developers](https://developers.facebook.com/) → crie um app do
   tipo **Business**.
2. Adicione o produto **WhatsApp**.
3. Anote o **Phone Number ID** e o **WhatsApp Business Account ID**.
4. Gere um **access token permanente** (via System User do Business Manager —
   o token de teste expira em 24 h).
5. Escolha um **verify token** qualquer, à sua escolha, para o webhook.

6. Copie o **app secret** do app (Configurações → Básico). Ele é obrigatório
   para receber status de entrega.

```env
META_GRAPH_API_VERSION="v21.0"
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_BUSINESS_ACCOUNT_ID=""
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_WEBHOOK_VERIFY_TOKEN=""
META_APP_SECRET=""
```

Alternativamente, configure pelo painel: os tokens ficam criptografados no
banco e nunca são exibidos depois de salvos.

### Webhook

Em **WhatsApp → Configuration → Webhook**:

- Callback URL: `https://SEU-DOMINIO/api/webhooks/whatsapp`
- Verify token: o mesmo de `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- Assine o campo `messages`

O webhook recebe os status `sent`, `delivered`, `read` e `failed`. O `message
id` é guardado para descartar entregas duplicadas — a Meta reenvia o mesmo
evento em caso de falha de confirmação.

### Duas autenticações diferentes

O verify token protege **apenas** o handshake inicial (o `GET` que a Meta faz
ao configurar o webhook). Os eventos chegam por `POST` e são autenticados pela
assinatura `X-Hub-Signature-256`: HMAC-SHA256 do corpo com o `META_APP_SECRET`.

Sem `META_APP_SECRET` definido, **todo POST é recusado com 403**. É deliberado:
aceitar eventos sem assinatura deixaria qualquer pessoa que descobrisse a URL
marcar mensagens como entregues ou como falhas.

Uma entrega marcada como `failed` pela operadora não é reenviada
automaticamente — reenviar geraria mensagem duplicada para o cliente. O job
passa a `FAILED` com o motivo, e a falha fica visível no histórico.

### Templates

Fora da janela de 24 h desde a última mensagem do cliente, a Meta **só** aceita
mensagens baseadas em template aprovado. Crie e aprove no Business Manager:

| Template | Uso |
| --- | --- |
| `appointment_created` | Novo agendamento |
| `appointment_confirmed` | Confirmação |
| `appointment_reminder` | Lembretes de 24 h e 2 h |
| `appointment_cancelled` | Cancelamento |
| `appointment_rescheduled` | Reagendamento |

A aprovação leva de minutos a alguns dias. Enquanto não houver template
aprovado, os envios falham com erro da Meta — visível no log da notificação.

---

## Rate limit distribuído (opcional)

O padrão é uma janela deslizante em memória. Em serverless com várias
instâncias, a contagem é **por instância**, então o limite efetivo é maior que
o configurado.

Para limite exato, use [Upstash Redis](https://upstash.com/):

```env
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
```

Basta definir as variáveis — o armazenamento troca sozinho, sem mudança de
código.
