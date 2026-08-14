'use server';

import { revalidatePath } from 'next/cache';
import {
  AgendamentoStatus,
  NotificationEvento,
  PagamentoMetodo,
  PagamentoStatus
} from '@prisma/client';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { registrarAuditoria } from '@/lib/audit';
import { requirePermissao } from '@/lib/auth-guards';
import { aposConcluirAgendamento } from '@/lib/agendamentos-efeitos';
import { cancelarNotificacoesPendentes } from '@/lib/notificacoes/eventos';
import type { ResultadoAgendamento } from '@/features/agendamentos/resultado';

/**
 * Ações de ciclo de vida do atendimento, executadas no painel.
 *
 * Todas devolvem `{ ok, erro }` em vez de lançar: são chamadas de server action
 * e o Next redige mensagens de exceção em produção — lançar faria a recepção
 * ver um digest genérico em vez de "este atendimento já foi concluído".
 *
 * Transições permitidas (o resto é recusado):
 *
 *   PENDENTE               → CONFIRMADO | CONCLUIDO | NAO_COMPARECEU
 *   CONFIRMADO             → CONCLUIDO | NAO_COMPARECEU
 *   CONCLUIDO / CANCELADO  → (nada)
 */

const LEMBRETES = [
  NotificationEvento.LEMBRETE_24H,
  NotificationEvento.LEMBRETE_2H
];

const EM_ABERTO: AgendamentoStatus[] = [
  AgendamentoStatus.PENDENTE,
  AgendamentoStatus.CONFIRMADO
];

const ROTULO_STATUS: Record<AgendamentoStatus, string> = {
  PENDENTE: 'pendente',
  CONFIRMADO: 'confirmado',
  CONCLUIDO: 'concluído',
  CANCELADO: 'cancelado',
  NAO_COMPARECEU: 'marcado como falta'
};

function revalidar(agendamentoId: string) {
  revalidatePath('/admin/dashboard/agendamento');
  revalidatePath('/admin/dashboard/overview');
  revalidatePath('/admin/dashboard/financeiro');
  revalidatePath('/agendamentos');
  revalidatePath(`/agendamento/${agendamentoId}`);
}

async function carregarParaTransicao(agendamentoId: string) {
  return prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    select: { id: true, status: true, valor: true }
  });
}

export async function confirmarAgendamento(
  agendamentoId: string
): Promise<ResultadoAgendamento> {
  const session = await requirePermissao('agendamento.editar');

  if (!session) {
    return { ok: false, erro: 'Você não tem permissão para esta ação.' };
  }

  const agendamento = await carregarParaTransicao(agendamentoId);

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  if (agendamento.status === AgendamentoStatus.CONFIRMADO) {
    return { ok: true, id: agendamentoId };
  }

  if (agendamento.status !== AgendamentoStatus.PENDENTE) {
    return {
      ok: false,
      erro: `Este atendimento está ${ROTULO_STATUS[agendamento.status]} e não pode ser confirmado.`
    };
  }

  try {
    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: {
        status: AgendamentoStatus.CONFIRMADO,
        confirmadoEm: new Date()
      }
    });
  } catch (erro) {
    logger.error('Falha ao confirmar agendamento', {
      appointmentId: agendamentoId,
      userId: session.user.id,
      erro
    });
    return { ok: false, erro: 'Não foi possível confirmar. Tente novamente.' };
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.confirmado',
    entidade: 'Agendamento',
    entidadeId: agendamentoId
  });

  revalidar(agendamentoId);

  return { ok: true, id: agendamentoId };
}

export async function concluirAgendamento(
  agendamentoId: string
): Promise<ResultadoAgendamento> {
  const session = await requirePermissao('agendamento.editar');

  if (!session) {
    return { ok: false, erro: 'Você não tem permissão para esta ação.' };
  }

  const agendamento = await carregarParaTransicao(agendamentoId);

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  if (agendamento.status === AgendamentoStatus.CONCLUIDO) {
    return { ok: true, id: agendamentoId };
  }

  if (!EM_ABERTO.includes(agendamento.status)) {
    return {
      ok: false,
      erro: `Este atendimento está ${ROTULO_STATUS[agendamento.status]} e não pode ser concluído.`
    };
  }

  try {
    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: {
        status: AgendamentoStatus.CONCLUIDO,
        concluidoEm: new Date()
      }
    });
  } catch (erro) {
    logger.error('Falha ao concluir agendamento', {
      appointmentId: agendamentoId,
      userId: session.user.id,
      erro
    });
    return { ok: false, erro: 'Não foi possível concluir. Tente novamente.' };
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.concluido',
    entidade: 'Agendamento',
    entidadeId: agendamentoId
  });

  // Um atendimento já concluído não pode gerar "seu horário é daqui a 2 h".
  await cancelarNotificacoesPendentes(agendamentoId, LEMBRETES);

  // Fora de qualquer transação: dispara o convite de avaliação.
  await aposConcluirAgendamento(agendamentoId);

  revalidar(agendamentoId);

  return { ok: true, id: agendamentoId };
}

export async function marcarFaltaAgendamento(
  agendamentoId: string
): Promise<ResultadoAgendamento> {
  const session = await requirePermissao('agendamento.editar');

  if (!session) {
    return { ok: false, erro: 'Você não tem permissão para esta ação.' };
  }

  const agendamento = await carregarParaTransicao(agendamentoId);

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  if (agendamento.status === AgendamentoStatus.NAO_COMPARECEU) {
    return { ok: true, id: agendamentoId };
  }

  if (!EM_ABERTO.includes(agendamento.status)) {
    return {
      ok: false,
      erro: `Este atendimento está ${ROTULO_STATUS[agendamento.status]} e não pode ser marcado como falta.`
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.agendamento.update({
        where: { id: agendamentoId },
        data: { status: AgendamentoStatus.NAO_COMPARECEU }
      });

      // Cliente que não veio não deixa cobrança pendente em aberto no
      // financeiro; se a barbearia cobrar taxa, registra o pagamento à parte.
      await tx.pagamento.updateMany({
        where: { agendamentoId, status: PagamentoStatus.PENDENTE },
        data: { status: PagamentoStatus.CANCELADO }
      });
    });
  } catch (erro) {
    logger.error('Falha ao marcar falta', {
      appointmentId: agendamentoId,
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível marcar a falta. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.naoCompareceu',
    entidade: 'Agendamento',
    entidadeId: agendamentoId
  });

  await cancelarNotificacoesPendentes(agendamentoId, LEMBRETES);

  revalidar(agendamentoId);

  return { ok: true, id: agendamentoId };
}

const PagamentoSchema = z.object({
  agendamentoId: z.string().uuid(),
  metodo: z.nativeEnum(PagamentoMetodo),
  observacao: z.string().trim().max(255).optional()
});

export async function registrarPagamento(entrada: {
  agendamentoId: string;
  metodo: PagamentoMetodo;
  observacao?: string;
}): Promise<ResultadoAgendamento> {
  const session = await requirePermissao('pagamento.registrar');

  if (!session) {
    return { ok: false, erro: 'Você não tem permissão para esta ação.' };
  }

  const parsed = PagamentoSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados do pagamento inválidos.' };
  }

  const { agendamentoId, metodo, observacao } = parsed.data;

  const agendamento = await prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    select: {
      id: true,
      valor: true,
      status: true,
      pagamento: { select: { id: true, status: true } }
    }
  });

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  if (agendamento.status === AgendamentoStatus.CANCELADO) {
    return {
      ok: false,
      erro: 'Este atendimento foi cancelado. Não é possível registrar pagamento.'
    };
  }

  if (agendamento.pagamento?.status === PagamentoStatus.PAGO) {
    return { ok: true, id: agendamentoId };
  }

  try {
    // Upsert porque agendamentos antigos podem não ter linha de pagamento —
    // ela passou a ser criada junto com o agendamento só depois.
    await prisma.pagamento.upsert({
      where: { agendamentoId },
      create: {
        agendamentoId,
        valor: agendamento.valor,
        status: PagamentoStatus.PAGO,
        metodo,
        pagoEm: new Date(),
        registradoPor: session.user.id,
        observacao: observacao || null
      },
      update: {
        status: PagamentoStatus.PAGO,
        metodo,
        pagoEm: new Date(),
        registradoPor: session.user.id,
        ...(observacao ? { observacao } : {})
      }
    });
  } catch (erro) {
    logger.error('Falha ao registrar pagamento', {
      appointmentId: agendamentoId,
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível registrar o pagamento. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'pagamento.registrado',
    entidade: 'Pagamento',
    entidadeId: agendamentoId,
    detalhes: { metodo, valor: Number(agendamento.valor) }
  });

  revalidar(agendamentoId);

  return { ok: true, id: agendamentoId };
}
