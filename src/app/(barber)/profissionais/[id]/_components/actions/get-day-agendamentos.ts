'use server';

import prisma from '@/lib/prisma';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { endOfDay, startOfDay } from 'date-fns';

export type DayAgendamento = {
  id: string;
  data: string;
  fim: string;
};

export const getDayAgendamentos = async (funcionarioId: string, date: Date) => {
  const agendamentos = await prisma.agendamento.findMany({
    where: {
      funcionarioId,
      status: {
        in: [...ACTIVE_AGENDAMENTO_STATUSES]
      },
      data: {
        lte: endOfDay(date),
        gte: startOfDay(date)
      }
    },
    select: {
      id: true,
      data: true,
      fim: true
    }
  });

  return agendamentos.map((agendamento) => ({
    id: agendamento.id,
    data: agendamento.data.toISOString(),
    fim: agendamento.fim.toISOString()
  })) satisfies DayAgendamento[];
};
