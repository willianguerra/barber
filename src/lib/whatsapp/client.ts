import { logger } from '@/lib/logger';
import { obterCredenciaisWhatsApp } from './config';

/**
 * Cliente da WhatsApp Cloud API (Meta).
 *
 * Fora da janela de 24 h desde a última mensagem do cliente, a Meta **só**
 * aceita mensagens de template aprovado. Por isso o envio padrão é por
 * template: é o único que funciona de forma confiável para lembretes e
 * confirmações, que quase sempre partem da barbearia.
 */

export type ResultadoWhatsApp =
  | { ok: true; messageId: string | null }
  | { ok: false; erro: string; permanente: boolean };

export type ParametroTemplate = { type: 'text'; text: string };

/** Normaliza para E.164 sem o '+', como a Graph API espera. */
export function normalizarParaE164(telefone: string): string {
  const digitos = telefone.replace(/\D/g, '');

  // Sem DDI, assume Brasil.
  return digitos.length <= 11 ? `55${digitos}` : digitos;
}

export async function enviarTemplateWhatsApp(params: {
  para: string;
  template: string;
  idioma?: string;
  parametros?: ParametroTemplate[];
}): Promise<ResultadoWhatsApp> {
  const credenciais = await obterCredenciaisWhatsApp();

  if (!credenciais) {
    return {
      ok: false,
      erro: 'WhatsApp não configurado.',
      permanente: true
    };
  }

  const url = `https://graph.facebook.com/${credenciais.graphApiVersion}/${credenciais.phoneNumberId}/messages`;

  try {
    const resposta = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credenciais.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizarParaE164(params.para),
        type: 'template',
        template: {
          name: params.template,
          language: { code: params.idioma ?? 'pt_BR' },
          ...(params.parametros && params.parametros.length > 0
            ? {
                components: [{ type: 'body', parameters: params.parametros }]
              }
            : {})
        }
      }),
      cache: 'no-store'
    });

    const corpo = (await resposta.json()) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number };
    };

    if (resposta.ok) {
      return { ok: true, messageId: corpo.messages?.[0]?.id ?? null };
    }

    // 4xx (fora 429) costuma ser template inexistente, número inválido ou
    // token errado — repetir não muda o resultado.
    const permanente =
      resposta.status >= 400 &&
      resposta.status < 500 &&
      resposta.status !== 429;

    logger.error('WhatsApp Cloud API recusou o envio', {
      integration: 'whatsapp',
      status: resposta.status,
      codigo: corpo.error?.code,
      detalhe: corpo.error?.message
    });

    return {
      ok: false,
      erro: corpo.error?.message ?? `Graph API respondeu ${resposta.status}.`,
      permanente
    };
  } catch (erro) {
    logger.error('Falha de rede ao chamar a WhatsApp Cloud API', {
      integration: 'whatsapp',
      erro
    });
    return {
      ok: false,
      erro: 'Falha de rede ao enviar mensagem.',
      permanente: false
    };
  }
}

/** Nomes dos templates que precisam estar aprovados no Business Manager. */
export const TEMPLATES_WHATSAPP = {
  AGENDAMENTO_CRIADO: 'appointment_created',
  AGENDAMENTO_CONFIRMADO: 'appointment_confirmed',
  AGENDAMENTO_REAGENDADO: 'appointment_rescheduled',
  AGENDAMENTO_CANCELADO: 'appointment_cancelled',
  LEMBRETE_24H: 'appointment_reminder',
  LEMBRETE_2H: 'appointment_reminder',
  AGENDAMENTO_CONCLUIDO: 'appointment_confirmed',
  PEDIDO_AVALIACAO: 'appointment_confirmed'
} as const;
