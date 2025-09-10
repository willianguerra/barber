'use server';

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
  if (
    !params.usuarioId ||
    !params.funcionarioId ||
    !params.servicoId ||
    !params.data
  ) {
    throw new Error('Campos obrigatórios não preenchidos');
  }

  const agendamento = await prisma.agendamento.create({
    data: {
      funcionarioId: params.funcionarioId,
      servicoId: params.servicoId,
      usuarioId: params.usuarioId,
      data: new Date(params.data)
    },
    include: {
      servico: true
    }
  });

  await prisma.pagamento.create({
    data: {
      agendamentoId: agendamento.id,
      valor: agendamento.servico.preco || 0
    }
  });

  revalidatePath('/');
  revalidatePath('/agendamento');
};
