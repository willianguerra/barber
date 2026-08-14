import { NextResponse } from 'next/server';
import { NotificationStatus } from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { tokensIguais } from '@/lib/crypto';
import {
  obterAppSecretMeta,
  obterVerifyTokenWhatsApp
} from '@/lib/whatsapp/config';
import {
  assinaturaConfere,
  descricaoDoErro,
  extrairStatuses,
  type CorpoWebhookWhatsApp,
  type StatusWhatsApp
} from '@/lib/whatsapp/webhook';

/**
 * Webhook de status de entrega da WhatsApp Cloud API.
 *
 * Duas autenticações diferentes, porque a Meta usa duas:
 *
 * - **GET** é o handshake de configuração: ela devolve `hub.challenge` e espera
 *   o mesmo valor de volta, junto do `hub.verify_token` que combinamos.
 * - **POST** traz os eventos e é autenticado pela assinatura
 *   `X-Hub-Signature-256` (HMAC-SHA256 do corpo cru com o app secret). Sem essa
 *   conferência, qualquer um que descubra a URL poderia forjar status de
 *   entrega — por isso o POST é **recusado** quando `META_APP_SECRET` não está
 *   definido, em vez de aceitar às cegas.
 *
 * A Meta reenvia o mesmo evento quando não recebe 200, então o processamento é
 * idempotente por (mensagem, status): reentregas não duplicam log.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const modo = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const desafio = searchParams.get('hub.challenge');

  const esperado = await obterVerifyTokenWhatsApp();

  if (!esperado) {
    logger.warn('Handshake do webhook do WhatsApp sem verify token definido', {
      integration: 'whatsapp'
    });
    return new NextResponse('Not found', { status: 404 });
  }

  if (modo !== 'subscribe' || !token || !tokensIguais(token, esperado)) {
    logger.warn('Handshake do webhook do WhatsApp recusado', {
      integration: 'whatsapp',
      modo
    });
    return new NextResponse('Forbidden', { status: 403 });
  }

  // A Meta exige o desafio devolvido cru, como texto.
  return new NextResponse(desafio ?? '', {
    status: 200,
    headers: { 'Content-Type': 'text/plain' }
  });
}

/**
 * Aplica um status a um envio já registrado.
 *
 * A ligação é pelo `messageId` que guardamos no `NotificationLog` no momento do
 * envio. Status de mensagem que não saiu daqui é simplesmente ignorado.
 */
async function aplicarStatus(evento: StatusWhatsApp) {
  const messageId = evento.id;
  const status = evento.status;

  if (!messageId || !status) {
    return false;
  }

  const envio = await prisma.notificationLog.findFirst({
    where: { messageId, sucesso: true },
    orderBy: { criadoEm: 'desc' },
    select: { jobId: true, canal: true }
  });

  if (!envio) {
    return false;
  }

  const detalhe = `status:${status}`;

  // Idempotência: a Meta reenvia o mesmo evento quando não recebe 200.
  const jaRegistrado = await prisma.notificationLog.findFirst({
    where: { jobId: envio.jobId, messageId, detalhe: { startsWith: detalhe } },
    select: { id: true }
  });

  if (jaRegistrado) {
    return true;
  }

  const falhou = status === 'failed';
  const descricao = descricaoDoErro(evento);

  await prisma.notificationLog.create({
    data: {
      jobId: envio.jobId,
      canal: envio.canal,
      sucesso: !falhou,
      messageId,
      detalhe: descricao ? `${detalhe} — ${descricao}` : detalhe
    }
  });

  if (falhou) {
    // Só marca quem estava como enviado: a fila não deve reprocessar (isso
    // duplicaria a mensagem), mas o painel precisa mostrar que não chegou.
    await prisma.notificationJob.updateMany({
      where: { id: envio.jobId, status: NotificationStatus.SENT },
      data: {
        status: NotificationStatus.FAILED,
        erro: descricao ?? 'A operadora reportou falha na entrega.'
      }
    });
  }

  return true;
}

export async function POST(req: Request) {
  const corpoCru = await req.text();
  const segredo = obterAppSecretMeta();

  if (
    !assinaturaConfere(
      corpoCru,
      req.headers.get('x-hub-signature-256'),
      segredo
    )
  ) {
    logger.warn('Webhook do WhatsApp com assinatura inválida ou ausente', {
      integration: 'whatsapp',
      appSecretDefinido: segredo !== null
    });

    return new NextResponse('Forbidden', { status: 403 });
  }

  let corpo: CorpoWebhookWhatsApp;

  try {
    corpo = JSON.parse(corpoCru) as CorpoWebhookWhatsApp;
  } catch {
    // 200 de propósito: corpo malformado não melhora com reenvio, e devolver
    // erro só faria a Meta repetir a entrega indefinidamente.
    return NextResponse.json({ recebido: true });
  }

  const statuses = extrairStatuses(corpo);
  let aplicados = 0;

  for (const evento of statuses) {
    try {
      if (await aplicarStatus(evento)) {
        aplicados += 1;
      }
    } catch (erro) {
      logger.error('Falha ao processar status do WhatsApp', {
        integration: 'whatsapp',
        erro
      });
    }
  }

  if (statuses.length > 0) {
    logger.info('Status de entrega do WhatsApp processados', {
      integration: 'whatsapp',
      recebidos: statuses.length,
      aplicados
    });
  }

  // Sempre 200: um erro nosso não deve fazer a Meta reenfileirar o evento.
  return NextResponse.json({ recebido: true });
}
