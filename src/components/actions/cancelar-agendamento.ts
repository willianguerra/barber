'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export const CancelarAgendamento = async (agendamentoId: string) => {
  await prisma.agendamento.delete({
    where: {
      id: agendamentoId
    }
  });

  revalidatePath('/');
  revalidatePath('/agendamentos');
};
