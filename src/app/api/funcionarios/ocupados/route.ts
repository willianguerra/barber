// pages/api/agendamentos/ocupados.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { parseISO, startOfDay, endOfDay } from 'date-fns';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const funcionarioId = searchParams.get('funcionarioId');
  const data = searchParams.get('data'); // formato yyyy-mm-dd

  if (!funcionarioId || !data) {
    return NextResponse.json([], { status: 200 });
  }

  // Garantimos que o dia está no horário local
  const dia = parseISO(data); // converte "2025-07-30" para objeto Date
  const inicioDoDia = startOfDay(dia); // 2025-07-30T00:00:00.000
  const fimDoDia = endOfDay(dia); // 2025-07-30T23:59:59.999

  const agendamentos = await prisma.agendamento.findMany({
    where: {
      funcionarioId,
      status: {
        in: [...ACTIVE_AGENDAMENTO_STATUSES]
      },
      data: {
        gte: inicioDoDia,
        lte: fimDoDia
      }
    }
  });

  const horas = agendamentos.map((a) => {
    const d = new Date(a.data);
    const h = d.getHours().toString().padStart(2, '0');
    const m = d.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  });

  return NextResponse.json(horas);
}
