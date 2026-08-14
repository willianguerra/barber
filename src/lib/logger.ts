/* eslint-disable no-console */

/**
 * Logging estruturado (JSON em produção, legível em dev).
 *
 * Regra inegociável: **nunca** logar senha, cookie, access token ou refresh
 * token. `sanitizar()` remove essas chaves de qualquer objeto de contexto antes
 * da escrita, para que um `logger.error('...', erroDaIntegracao)` descuidado não
 * vaze credencial no stdout do servidor.
 */

type Nivel = 'debug' | 'info' | 'warn' | 'error';

export type LogContexto = {
  appointmentId?: string;
  userId?: string;
  funcionarioId?: string;
  integration?: string;
  jobId?: string;
  [chave: string]: unknown;
};

const CHAVES_SENSIVEIS = [
  'senha',
  'password',
  'token',
  'accesstoken',
  'refreshtoken',
  'access_token',
  'refresh_token',
  'authorization',
  'cookie',
  'secret',
  'apikey',
  'api_key',
  'clientsecret',
  'client_secret',
  'verifytoken',
  'verify_token'
];

function chaveSensivel(chave: string) {
  const normalizada = chave.toLowerCase().replace(/[^a-z_]/g, '');
  return CHAVES_SENSIVEIS.some((sensivel) => normalizada.includes(sensivel));
}

export function sanitizar(valor: unknown, profundidade = 0): unknown {
  if (profundidade > 4 || valor === null || valor === undefined) {
    return valor;
  }

  if (valor instanceof Error) {
    return {
      name: valor.name,
      message: valor.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : valor.stack
    };
  }

  if (Array.isArray(valor)) {
    return valor.map((item) => sanitizar(item, profundidade + 1));
  }

  if (typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).map(([chave, item]) => [
        chave,
        chaveSensivel(chave) ? '[REDACTED]' : sanitizar(item, profundidade + 1)
      ])
    );
  }

  return valor;
}

function escrever(nivel: Nivel, mensagem: string, contexto?: LogContexto) {
  const registro = {
    nivel,
    mensagem,
    timestamp: new Date().toISOString(),
    ...(contexto ? (sanitizar(contexto) as object) : {})
  };

  const saida =
    process.env.NODE_ENV === 'production'
      ? JSON.stringify(registro)
      : `[${nivel.toUpperCase()}] ${mensagem} ${
          contexto ? JSON.stringify(sanitizar(contexto)) : ''
        }`;

  if (nivel === 'error') {
    console.error(saida);
  } else if (nivel === 'warn') {
    console.warn(saida);
  } else {
    console.log(saida);
  }
}

export const logger = {
  debug: (mensagem: string, contexto?: LogContexto) => {
    if (process.env.NODE_ENV !== 'production') {
      escrever('debug', mensagem, contexto);
    }
  },
  info: (mensagem: string, contexto?: LogContexto) =>
    escrever('info', mensagem, contexto),
  warn: (mensagem: string, contexto?: LogContexto) =>
    escrever('warn', mensagem, contexto),
  error: (mensagem: string, contexto?: LogContexto) =>
    escrever('error', mensagem, contexto)
};
