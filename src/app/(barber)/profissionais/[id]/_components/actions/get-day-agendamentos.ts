'use server';

import prisma from '@/lib/prisma';
import { endOfDay, startOfDay } from 'date-fns';

export const getDayAgendamentos = async (funcionarioId: string, date: Date) => {
  const Agendamentos = await prisma.agendamento.findMany({
    where: {
      funcionarioId,
      data: {
        lte: endOfDay(date),
        gte: startOfDay(date)
      }
    }
  });

  return Agendamentos;
};
