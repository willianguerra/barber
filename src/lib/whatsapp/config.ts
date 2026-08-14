import prisma from '@/lib/prisma';
import { SINGLETON_ID } from '@/lib/configuracao';
import { criptografiaDisponivel, descriptografar } from '@/lib/crypto';
import { logger } from '@/lib/logger';

/**
 * Credenciais da WhatsApp Cloud API.
 *
 * A fonte preferida é o banco (configurado pelo painel, com os tokens
 * criptografados). As variáveis de ambiente servem de alternativa para quem
 * prefere gerenciar segredos fora da aplicação.
 *
 * Nada aqui devolve segredo para o cliente: as telas usam apenas
 * `statusWhatsApp()`, que expõe status e metadados, nunca o token.
 */

export type CredenciaisWhatsApp = {
  phoneNumberId: string;
  accessToken: string;
  graphApiVersion: string;
  businessAccountId: string | null;
};

export async function obterCredenciaisWhatsApp(): Promise<CredenciaisWhatsApp | null> {
  const config = await prisma.configuracaoWhatsApp.findUnique({
    where: { id: SINGLETON_ID }
  });

  if (config?.ativo && config.phoneNumberId && config.accessToken) {
    try {
      return {
        phoneNumberId: config.phoneNumberId,
        accessToken: descriptografar(config.accessToken),
        graphApiVersion: config.graphApiVersion,
        businessAccountId: config.businessAccountId
      };
    } catch (erro) {
      // Chave trocada ou registro corrompido: melhor cair para o ambiente do
      // que derrubar o processamento da fila.
      logger.error('Não foi possível descriptografar o token do WhatsApp', {
        integration: 'whatsapp',
        erro
      });
    }
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    return null;
  }

  return {
    phoneNumberId,
    accessToken,
    graphApiVersion: process.env.META_GRAPH_API_VERSION ?? 'v21.0',
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? null
  };
}

export async function whatsappConfigurado(): Promise<boolean> {
  return (await obterCredenciaisWhatsApp()) !== null;
}

/**
 * Verify token do webhook — o segredo que a Meta devolve no handshake inicial.
 *
 * Mesma ordem de precedência das credenciais de envio: banco primeiro (onde ele
 * está criptografado), ambiente como alternativa.
 */
export async function obterVerifyTokenWhatsApp(): Promise<string | null> {
  const config = await prisma.configuracaoWhatsApp.findUnique({
    where: { id: SINGLETON_ID },
    select: { verifyToken: true }
  });

  if (config?.verifyToken) {
    try {
      return descriptografar(config.verifyToken);
    } catch (erro) {
      logger.error('Não foi possível descriptografar o verify token', {
        integration: 'whatsapp',
        erro
      });
    }
  }

  return process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ?? null;
}

/**
 * App secret da Meta, usado para conferir a assinatura dos webhooks.
 *
 * O verify token só protege o handshake (GET). Sem o app secret, qualquer um
 * que descubra a URL pode **postar** eventos falsos de entrega — por isso o
 * webhook recusa POSTs quando esta variável não está definida.
 */
export function obterAppSecretMeta(): string | null {
  return process.env.META_APP_SECRET ?? null;
}

export type StatusWhatsApp = {
  configurado: boolean;
  ativo: boolean;
  origem: 'banco' | 'ambiente' | null;
  numeroConectado: string | null;
  phoneNumberId: string | null;
  graphApiVersion: string;
  ultimoErro: string | null;
  criptografiaDisponivel: boolean;
};

/** Resumo seguro para exibir na tela de integrações. */
export async function statusWhatsApp(): Promise<StatusWhatsApp> {
  const config = await prisma.configuracaoWhatsApp.findUnique({
    where: { id: SINGLETON_ID }
  });

  const noBanco = Boolean(config?.phoneNumberId && config?.accessToken);
  const noAmbiente = Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN
  );

  return {
    configurado: noBanco || noAmbiente,
    ativo: Boolean(config?.ativo) || (!noBanco && noAmbiente),
    origem: noBanco ? 'banco' : noAmbiente ? 'ambiente' : null,
    numeroConectado: config?.numeroConectado ?? null,
    phoneNumberId:
      config?.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID ?? null,
    graphApiVersion:
      config?.graphApiVersion ?? process.env.META_GRAPH_API_VERSION ?? 'v21.0',
    ultimoErro: config?.ultimoErro ?? null,
    criptografiaDisponivel: criptografiaDisponivel()
  };
}
