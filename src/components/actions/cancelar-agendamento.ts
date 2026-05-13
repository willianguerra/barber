'use server';

import { isAdminSession, requireSession } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export const CancelarAgendamento = async (agendamentoId: string) => {
  const session = await requireSession();

  if (!session) {
    throw new Error('Usuario nao autenticado');
  }

  const agendamento = await prisma.agendamento.findUnique({
    where: {
      id: agendamentoId
    },
    select: {
      usuarioId: true,
      status: true
    }
  });

  if (!agendamento) {
    throw new Error('Agendamento nao encontrado');
  }

  if (!isAdminSession(session) && agendamento.usuarioId !== session.user.id) {
    throw new Error('Acesso negado');
  }

  if (agendamento.status === 'CANCELADO') {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.agendamento.update({
      where: {
        id: agendamentoId
      },
      data: {
        status: 'CANCELADO',
        canceladoEm: new Date(),
        canceladoPorId: session.user.id
      }
    });

    await tx.pagamento.updateMany({
      where: {
        agendamentoId,
        status: 'PENDENTE'
      },
      data: {
        status: 'CANCELADO'
      }
    });
  });

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');
};
