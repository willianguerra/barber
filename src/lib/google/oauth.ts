/**
 * Peças compartilhadas entre o início do consentimento e o callback do Google
 * Agenda. Ficam aqui para que as duas rotas não divirjam no nome do cookie nem
 * no destino do redirecionamento.
 */

export const COOKIE_OAUTH_GOOGLE = 'gcal_oauth_state';

/** O consentimento não deveria levar mais que alguns minutos. */
export const MAX_IDADE_STATE_SEGUNDOS = 10 * 60;

export const PAGINA_INTEGRACOES = '/admin/dashboard/configuracoes/integracoes';

/**
 * Motivos de falha do fluxo, por código.
 *
 * Só o **código** viaja na query string; o texto é resolvido no servidor ao
 * renderizar a página. Se a mensagem viajasse pronta, qualquer pessoa poderia
 * mandar um link que exibe o texto que quisesse dentro do painel autenticado.
 */
export const MOTIVOS_GOOGLE = {
  sem_funcionario: 'Profissional não informado.',
  sem_credenciais: 'Credenciais do Google Agenda não configuradas no servidor.',
  sem_criptografia:
    'Defina INTEGRATION_ENCRYPTION_KEY antes de conectar integrações.',
  funcionario_invalido: 'Profissional não encontrado ou inativo.',
  nao_autorizado: 'Você só pode conectar a sua própria agenda.',
  cancelado: 'Autorização cancelada no Google.',
  resposta_incompleta: 'Resposta incompleta do Google.',
  state_expirado: 'A autorização expirou. Tente conectar novamente.',
  state_invalido: 'Não foi possível validar a autorização.',
  troca_recusada: 'O Google recusou a autorização. Tente novamente.',
  falha_rede: 'Não foi possível falar com o Google. Tente novamente.',
  sem_access_token: 'O Google não devolveu um token de acesso.',
  sem_refresh_token:
    'O Google não devolveu autorização de longa duração. Remova o acesso em myaccount.google.com e conecte novamente.',
  falha_gravacao: 'Não foi possível salvar a conexão. Tente novamente.'
} as const;

export type MotivoGoogle = keyof typeof MOTIVOS_GOOGLE;

export function mensagemDoMotivo(motivo: string | undefined): string {
  return (
    MOTIVOS_GOOGLE[motivo as MotivoGoogle] ??
    'Não foi possível conectar a agenda. Tente novamente.'
  );
}

/** Destino de volta ao painel com o resultado da conexão. */
export function destinoIntegracoes(
  req: Request,
  resultado: 'conectado' | 'erro',
  motivo?: MotivoGoogle
): URL {
  const url = new URL(PAGINA_INTEGRACOES, req.url);
  url.searchParams.set('google', resultado);

  if (motivo) {
    url.searchParams.set('motivo', motivo);
  }

  return url;
}

/**
 * Lê o email da conta a partir do `id_token` devolvido pelo Google.
 *
 * O token chega **diretamente** do endpoint de token do Google, por TLS, em uma
 * troca que nós iniciamos — não é um token recebido do navegador. Por isso o
 * payload pode ser lido sem verificar a assinatura; não há terceiro no caminho
 * capaz de tê-lo forjado.
 */
export function emailDoIdToken(idToken: string | undefined): string | null {
  if (!idToken) {
    return null;
  }

  const payload = idToken.split('.')[1];

  if (!payload) {
    return null;
  }

  try {
    const json = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { email?: string };

    return json.email ?? null;
  } catch {
    return null;
  }
}
