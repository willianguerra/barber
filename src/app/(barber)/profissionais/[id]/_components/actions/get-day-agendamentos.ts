'use server';

import prisma from '@/lib/prisma';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { endOfDay, startOfDay } from 'date-fns';

export const getDayAgendamentos = async (funcionarioId: string, date: Date) => {
  const Agendamentos = await prisma.agendamento.findMany({
    where: {
      funcionarioId,
      status: {
        in: [...ACTIVE_AGENDAMENTO_STATUSES]
      },
      data: {
        lte: endOfDay(date),
        gte: startOfDay(date)
      }
    }
  });

  return Agendamentos;
};
