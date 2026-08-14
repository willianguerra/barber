# Segurança

## ⚠️ Ação obrigatória: rotacionar credenciais

O arquivo `.env` esteve versionado neste repositório. Ele foi removido do controle
de versão, mas **continua no histórico do Git** — qualquer pessoa com acesso ao
repositório (ou a um clone/fork antigo) consegue recuperá-lo.

Remover o arquivo não invalida as credenciais. **Todas as credenciais abaixo devem
ser rotacionadas:**

| Credencial | Onde rotacionar |
| --- | --- |
| `DATABASE_URL` | Trocar a senha do usuário no provedor Postgres (Neon, Supabase, RDS…) |
| `NEXTAUTH_SECRET` | Gerar novo: `openssl rand -base64 32` (invalida as sessões ativas) |
| `GOOGLE_CLIENT_SECRET` | Google Cloud Console → APIs & Services → Credentials → reset do secret |
| `CLOUDINARY_API_SECRET` | Cloudinary Console → Settings → Access Keys → gerar nova chave |

Depois de rotacionar, atualize o `.env` local e as variáveis de ambiente do
deploy (Vercel → Settings → Environment Variables).

### Opcional: limpar o histórico

Rotacionar já elimina o risco. Se ainda assim quiser remover o arquivo do
histórico, use [`git filter-repo`](https://github.com/newren/git-filter-repo):

```bash
git filter-repo --path .env --invert-paths
```

Isso reescreve o histórico e exige `--force` no push, quebrando clones
existentes. Coordene com quem mais usa o repositório antes.

## Práticas adotadas no projeto

- `.env`, `.env.*` ignorados pelo Git; só `.env.example` é versionado.
- `.env.example` nunca contém valores reais.
- Segredos nunca são enviados ao cliente: as variáveis de integração são lidas
  apenas em código de servidor (nada com prefixo `NEXT_PUBLIC_`).
- Tokens de integração (Google Calendar, WhatsApp) são criptografados no banco
  com `INTEGRATION_ENCRYPTION_KEY` e nunca retornados por API depois de salvos.
- Erros técnicos são registrados no servidor; o cliente recebe mensagens
  genéricas, sem stack trace nem detalhe de banco.

## Reportar uma vulnerabilidade

Abra uma issue privada ou entre em contato com o mantenedor do repositório.
Não divulgue publicamente antes da correção.
