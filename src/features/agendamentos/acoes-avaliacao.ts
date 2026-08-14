'use server';

import { revalidatePath } from 'next/cache';
import { AgendamentoStatus } from '@prisma/client';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { registrarAuditoria } from '@/lib/audit';
import { REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import {
  ACAO_AVALIAR,
  MENSAGENS_TOKEN,
  marcarTokenUsado,
  validarTokenAgendamento
} from '@/features/agendamentos/token';

/**
 * Avaliação enviada pelo link que chega depois do atendimento.
 *
 * O token de avaliação é de **uso único**: uma vez enviada, o link para de
 * funcionar. Sem isso, quem tivesse o link poderia reescrever a nota do
 * profissional quantas vezes quisesse.
 */

const AvaliacaoSchema = z.object({
  nota: z.coerce.number().int().min(1, 'Escolha uma nota.').max(5),
  comentario: z
    .string()
    .trim()
    .max(1000, 'O comentário é muito longo.')
    .optional()
    .transform((valor) => valor || null),
  publica: z.boolean().default(true)
});

export type ResultadoAvaliacao = { ok: true } | { ok: false; erro: string };

export async function enviarAvaliacaoPorToken(entrada: {
  agendamentoId: string;
  token: string;
  nota: number;
  comentario?: string;
  publica?: boolean;
}): Promise<ResultadoAvaliacao> {
  const limite = await verificarRateLimit(
    REGRAS.avaliacao,
    `agendamento:${entrada.agendamentoId}`
  );

  if (!limite.permitido) {
    return { ok: false, erro: 'Muitas tentativas seguidas. Aguarde um pouco.' };
  }

  const parsed = AvaliacaoSchema.safeParse({
    nota: entrada.nota,
    comentario: entrada.comentario,
    publica: entrada.publica ?? true
  });

  if (!parsed.success) {
    return {
      ok: false,
      erro: parsed.error.issues[0]?.message ?? 'Dados inválidos.'
    };
  }

  const validacao = await validarTokenAgendamento({
    agendamentoId: entrada.agendamentoId,
    token: entrada.token,
    acao: ACAO_AVALIAR,
    usoUnico: true
  });

  if (!validacao.ok) {
    return { ok: false, erro: MENSAGENS_TOKEN[validacao.motivo] };
  }

  const agendamento = await prisma.agendamento.findUnique({
    where: { id: entrada.agendamentoId },
    select: {
      id: true,
      status: true,
      usuarioId: true,
      funcionarioId: true,
      avaliacao: { select: { id: true } }
    }
  });

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  if (agendamento.status !== AgendamentoStatus.CONCLUIDO) {
    return {
      ok: false,
      erro: 'Só é possível avaliar um atendimento já concluído.'
    };
  }

  if (agendamento.avaliacao) {
    return { ok: false, erro: 'Este atendimento já foi avaliado. Obrigado!' };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.avaliacao.create({
        data: {
          agendamentoId: agendamento.id,
          usuarioId: agendamento.usuarioId,
          funcionarioId: agendamento.funcionarioId,
          nota: parsed.data.nota,
          comentario: parsed.data.comentario,
          publica: parsed.data.publica
        }
      });
    });

    await marcarTokenUsado(validacao.token.tokenId);
  } catch (erro) {
    logger.error('Falha ao gravar avaliação', {
      appointmentId: agendamento.id,
      erro
    });

    return {
      ok: false,
      erro: 'Não foi possível registrar sua avaliação. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: agendamento.usuarioId,
    acao: 'avaliacao.criada',
    entidade: 'Avaliacao',
    entidadeId: agendamento.id,
    detalhes: { nota: parsed.data.nota }
  });

  revalidatePath(`/agendamento/${agendamento.id}/avaliar`);
  revalidatePath('/profissionais');

  return { ok: true };
}
