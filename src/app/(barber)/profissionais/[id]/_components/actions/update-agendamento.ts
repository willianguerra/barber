'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

interface UpdateAgendamentoProps {
  id: string;
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  data: Date | string;
}

export const updateAgendamento = async (params: UpdateAgendamentoProps) => {
  const { id, funcionarioId, servicoId, usuarioId, data } = params;

  if (!id || !usuarioId || !funcionarioId || !servicoId || !data) {
    throw new Error('Campos obrigatórios não preenchidos');
  }

  await prisma.agendamento.update({
    where: { id },
    data: {
      funcionarioId,
      servicoId,
      usuarioId,
      data: new Date(data)
    }
  });

  revalidatePath('/');
  revalidatePath('/agendamento');
};
