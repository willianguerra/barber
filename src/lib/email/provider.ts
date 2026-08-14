import { logger } from '@/lib/logger';

/**
 * Abstração de envio de email.
 *
 * O restante do sistema fala só com esta interface — trocar o Resend por SES ou
 * SMTP é escrever outra implementação, sem tocar nas notificações. A
 * implementação atual usa a API REST do Resend via `fetch`, sem SDK: uma
 * dependência a menos e nada de acoplamento a tipos de terceiros.
 */

export type EmailParaEnviar = {
  para: string;
  assunto: string;
  html: string;
  texto?: string;
  responderPara?: string;
};

export type ResultadoEnvio =
  | { ok: true; messageId: string | null }
  | { ok: false; erro: string; permanente: boolean };

export interface EmailProvider {
  readonly nome: string;
  enviar(email: EmailParaEnviar): Promise<ResultadoEnvio>;
}

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export class ResendEmailProvider implements EmailProvider {
  readonly nome = 'resend';

  constructor(
    private readonly apiKey: string,
    private readonly remetente: string
  ) {}

  async enviar(email: EmailParaEnviar): Promise<ResultadoEnvio> {
    try {
      const resposta = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: this.remetente,
          to: [email.para],
          subject: email.assunto,
          html: email.html,
          ...(email.texto ? { text: email.texto } : {}),
          ...(email.responderPara ? { reply_to: email.responderPara } : {})
        })
      });

      if (resposta.ok) {
        const corpo = (await resposta.json()) as { id?: string };
        return { ok: true, messageId: corpo.id ?? null };
      }

      const detalhe = await resposta.text();

      // 4xx (fora 429) é problema do payload — repetir não resolve.
      const permanente =
        resposta.status >= 400 &&
        resposta.status < 500 &&
        resposta.status !== 429;

      logger.error('Resend recusou o envio', {
        integration: 'resend',
        status: resposta.status,
        detalhe
      });

      return {
        ok: false,
        erro: `Resend respondeu ${resposta.status}.`,
        permanente
      };
    } catch (erro) {
      logger.error('Falha de rede ao chamar o Resend', {
        integration: 'resend',
        erro
      });
      return {
        ok: false,
        erro: 'Falha de rede ao enviar email.',
        permanente: false
      };
    }
  }
}

/** Usado quando não há credencial: registra e falha de forma explícita. */
export class EmailProviderNaoConfigurado implements EmailProvider {
  readonly nome = 'nao-configurado';

  async enviar(): Promise<ResultadoEnvio> {
    return {
      ok: false,
      erro: 'Envio de email não configurado (RESEND_API_KEY ausente).',
      permanente: true
    };
  }
}

export async function emailConfigurado(): Promise<boolean> {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function obterEmailProvider(): EmailProvider {
  const apiKey = process.env.RESEND_API_KEY;
  const remetente = process.env.EMAIL_FROM;

  if (!apiKey || !remetente) {
    return new EmailProviderNaoConfigurado();
  }

  return new ResendEmailProvider(apiKey, remetente);
}
