'use server';

import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { isAdminSession, requireSession } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

interface UpdateAgendamentoProps {
  id: string;
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  data: Date | string;
}

const LOCKED_STATUSES = ['CANCELADO', 'CONCLUIDO', 'NAO_COMPARECEU'];

export const updateAgendamento = async (params: UpdateAgendamentoProps) => {
  const session = await requireSession();
  const { id, funcionarioId, servicoId, usuarioId, data } = params;

  if (!session) {
    throw new Error('Usuario nao autenticado');
  }

  if (!id || !usuarioId || !funcionarioId || !servicoId || !data) {
    throw new Error('Campos obrigatorios nao preenchidos');
  }

  const existingAgendamento = await prisma.agendamento.findUnique({
    where: { id },
    select: {
      usuarioId: true,
      status: true
    }
  });

  if (!existingAgendamento) {
    throw new Error('Agendamento nao encontrado');
  }

  if (
    !isAdminSession(session) &&
    existingAgendamento.usuarioId !== session.user.id
  ) {
    throw new Error('Acesso negado');
  }

  if (LOCKED_STATUSES.includes(existingAgendamento.status)) {
    throw new Error('Este agendamento nao pode mais ser alterado');
  }

  await prisma.$transaction(async (tx) => {
    const agendamentoData = await buildAgendamentoData(
      {
        funcionarioId,
        servicoId,
        usuarioId: isAdminSession(session) ? usuarioId : session.user.id,
        data
      },
      tx
    );

    await assertAgendamentoSlotAvailable(
      {
        funcionarioId: agendamentoData.funcionarioId,
        usuarioId: agendamentoData.usuarioId,
        inicio: agendamentoData.data,
        fim: agendamentoData.fim,
        ignoreAgendamentoId: id
      },
      tx
    );

    await tx.agendamento.update({
      where: { id },
      data: {
        ...agendamentoData,
        reagendadoEm: new Date()
      }
    });
  });

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');
};
