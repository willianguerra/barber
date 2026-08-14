import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Partes puras do webhook do WhatsApp, separadas da rota para poderem ser
 * testadas: a rota em si só orquestra banco e log.
 */

export type StatusWhatsApp = {
  id?: string;
  status?: string;
  timestamp?: string;
  recipient_id?: string;
  errors?: { code?: number; title?: string; message?: string }[];
};

export type CorpoWebhookWhatsApp = {
  object?: string;
  entry?: {
    changes?: {
      field?: string;
      value?: { statuses?: StatusWhatsApp[] };
    }[];
  }[];
};

/**
 * Confere a assinatura `X-Hub-Signature-256` da Meta.
 *
 * HMAC-SHA256 do **corpo cru** com o app secret. Precisa ser o corpo cru, não
 * o JSON reserializado: qualquer diferença de espaçamento ou ordem de chaves
 * muda o hash. A comparação é em tempo constante.
 *
 * Sem segredo configurado, devolve `false` — recusar é mais seguro que aceitar
 * um POST não autenticado que grava no banco.
 */
export function assinaturaConfere(
  corpoCru: string,
  cabecalho: string | null,
  segredo: string | null
): boolean {
  if (!segredo || !cabecalho?.startsWith('sha256=')) {
    return false;
  }

  const hex = cabecalho.slice('sha256='.length);

  // `Buffer.from` com hex inválido trunca em silêncio; validar antes evita
  // comparar contra um buffer curto por acidente.
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    return false;
  }

  const recebida = Buffer.from(hex, 'hex');
  const calculada = createHmac('sha256', segredo).update(corpoCru).digest();

  return (
    recebida.length === calculada.length && timingSafeEqual(recebida, calculada)
  );
}

/** Achata a estrutura aninhada da Meta em uma lista de status. */
export function extrairStatuses(corpo: CorpoWebhookWhatsApp): StatusWhatsApp[] {
  return (
    corpo.entry?.flatMap(
      (entrada) =>
        entrada.changes?.flatMap((mudanca) => mudanca.value?.statuses ?? []) ??
        []
    ) ?? []
  );
}

/** Texto legível do erro reportado pela operadora, quando houver. */
export function descricaoDoErro(evento: StatusWhatsApp): string | null {
  const erro = evento.errors?.[0];

  if (!erro) {
    return null;
  }

  return `${erro.title ?? 'Falha na entrega'}${
    erro.message ? `: ${erro.message}` : ''
  }`;
}
