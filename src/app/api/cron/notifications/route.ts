import { NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { processarFilaNotificacoes } from '@/lib/notificacoes/processador';
import { reprocessarSincronizacoesPendentes } from '@/lib/google/sync';
import { tokensIguais } from '@/lib/crypto';

/**
 * Rota de cron: entrega notificações pendentes e reprocessa sincronizações do
 * Google que falharam.
 *
 * Protegida por `CRON_SECRET`. A comparação é em tempo constante — comparar
 * segredos com `===` vaza informação por timing.
 *
 * Processa em lotes limitados para caber no tempo máximo de execução do
 * ambiente serverless; o que sobrar é pego na próxima passada.
 */

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function autorizado(req: Request): boolean {
  const segredo = process.env.CRON_SECRET;

  if (!segredo) {
    return false;
  }

  const header = req.headers.get('authorization') ?? '';
  const enviado = header.startsWith('Bearer ') ? header.slice(7) : header;

  return tokensIguais(enviado, segredo);
}

async function executar() {
  const inicio = Date.now();

  const [notificacoes, google] = await Promise.all([
    processarFilaNotificacoes(),
    reprocessarSincronizacoesPendentes()
  ]);

  const resumo = {
    notificacoes,
    google,
    duracaoMs: Date.now() - inicio
  };

  logger.info('Cron executado', resumo);

  return resumo;
}

export async function GET(req: Request) {
  if (!autorizado(req)) {
    // Mensagem genérica: não revela se o segredo existe ou está só errado.
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    return NextResponse.json({ ok: true, ...(await executar()) });
  } catch (erro) {
    logger.error('Falha na execução do cron', { erro });
    return NextResponse.json(
      { error: 'Falha ao processar a fila.' },
      { status: 500 }
    );
  }
}

/** A Vercel chama por GET; POST fica disponível para cron externo. */
export const POST = GET;
