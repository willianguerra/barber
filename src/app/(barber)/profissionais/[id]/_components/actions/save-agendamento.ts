'use server';

import { AgendamentoOrigem } from '@prisma/client';
import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { isAdminSession, requireSession } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

interface SaveAgendamentoProps {
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  data: Date | string;
  id?: string;
}

export const saveAgendamento = async (params: SaveAgendamentoProps) => {
  const session = await requireSession();

  if (!session) {
    throw new Error('Usuario nao autenticado');
  }

  const usuarioId = isAdminSession(session)
    ? params.usuarioId
    : session.user.id;

  if (
    !usuarioId ||
    !params.funcionarioId ||
    !params.servicoId ||
    !params.data
  ) {
    throw new Error('Campos obrigatorios nao preenchidos');
  }

  if (!isAdminSession(session) && params.usuarioId !== session.user.id) {
    throw new Error('Acesso negado');
  }

  await prisma.$transaction(async (tx) => {
    const agendamentoData = await buildAgendamentoData(
      {
        funcionarioId: params.funcionarioId,
        servicoId: params.servicoId,
        usuarioId,
        data: params.data,
        origem: isAdminSession(session)
          ? AgendamentoOrigem.ADMIN
          : AgendamentoOrigem.CLIENTE
      },
      tx
    );

    await assertAgendamentoSlotAvailable(
      {
        funcionarioId: agendamentoData.funcionarioId,
        usuarioId: agendamentoData.usuarioId,
        inicio: agendamentoData.data,
        fim: agendamentoData.fim
      },
      tx
    );

    const agendamento = await tx.agendamento.create({
      data: agendamentoData
    });

    await tx.pagamento.create({
      data: {
        agendamentoId: agendamento.id,
        valor: agendamentoData.valor
      }
    });
  });

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');
};
