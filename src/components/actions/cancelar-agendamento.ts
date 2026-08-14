'use server';

import { addMinutes } from 'date-fns';

import { isAdminSession, requireSession } from '@/lib/auth-guards';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { aposCancelarAgendamento } from '@/lib/agendamentos-efeitos';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import type { ResultadoAgendamento } from '@/features/agendamentos/resultado';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export const CancelarAgendamento = async (
  agendamentoId: string
): Promise<ResultadoAgendamento> => {
  const session = await requireSession();

  if (!session) {
    return { ok: false, erro: 'Faça login para cancelar o agendamento.' };
  }

  // Chave pelo id do usuário, não pelo IP: a action só roda autenticada, e o id
  // é o identificador estável mesmo quando o cliente troca de rede.
  const limiteTentativas = await verificarRateLimit(
    REGRAS.cancelamento,
    `usuario:${session.user.id}`
  );

  if (!limiteTentativas.permitido) {
    return {
      ok: false,
      erro: 'Muitas tentativas de cancelamento. Aguarde alguns minutos.'
    };
  }

  const agendamento = await prisma.agendamento.findUnique({
    where: {
      id: agendamentoId
    },
    select: {
      usuarioId: true,
      status: true,
      data: true
    }
  });

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  const ehAdministrativo = isAdminSession(session);

  if (!ehAdministrativo && agendamento.usuarioId !== session.user.id) {
    return { ok: false, erro: 'Você não pode cancelar este agendamento.' };
  }

  // Já cancelado: nada a fazer, e repetir a ação não é um erro.
  if (agendamento.status === 'CANCELADO') {
    return { ok: true, id: agendamentoId };
  }

  // A política de cancelamento vale para o cliente; quem atende no balcão
  // precisa conseguir cancelar mesmo em cima da hora.
  if (!ehAdministrativo) {
    const config = await getConfiguracaoAgendamento();

    if (!config.permitirCancelamento) {
      return {
        ok: false,
        erro: 'O cancelamento pelo site está desativado. Entre em contato com a barbearia.'
      };
    }

    const limite = addMinutes(new Date(), config.antecedenciaCancelaMin);

    if (agendamento.data < limite) {
      return {
        ok: false,
        erro: `Cancelamentos só são aceitos com ${config.antecedenciaCancelaMin} minutos de antecedência. Entre em contato com a barbearia.`
      };
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.agendamento.update({
        where: { id: agendamentoId },
        data: {
          status: 'CANCELADO',
          canceladoEm: new Date(),
          canceladoPorId: session.user.id
        }
      });

      // Cobrança pendente de atendimento cancelado não deve seguir aberta no
      // financeiro.
      await tx.pagamento.updateMany({
        where: { agendamentoId, status: 'PENDENTE' },
        data: { status: 'CANCELADO' }
      });
    });
  } catch (erro) {
    logger.error('Falha ao cancelar agendamento', {
      appointmentId: agendamentoId,
      userId: session.user.id,
      erro
    });

    return {
      ok: false,
      erro: 'Não foi possível cancelar o agendamento. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.cancelado',
    entidade: 'Agendamento',
    entidadeId: agendamentoId
  });

  await aposCancelarAgendamento(agendamentoId);

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');

  return { ok: true, id: agendamentoId };
};
