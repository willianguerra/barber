import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(request: Request, { params }: { params: any }) {
  const { slug } = params;

  if (!slug) {
    return NextResponse.json(
      { error: 'ID de usuário é obrigatório' },
      { status: 400 }
    );
  }

  const [confirmedAgendamentos, finishedAgendamentos] = await Promise.all([
    prisma.agendamento.findMany({
      where: {
        usuarioId: slug,
        data: {
          gte: new Date()
        }
      },
      include: {
        servico: true,
        funcionario: true
      }
    }),

    prisma.agendamento.findMany({
      where: {
        usuarioId: slug,
        data: {
          lt: new Date()
        }
      },
      include: {
        servico: true,
        funcionario: true
      }
    })
  ]);

  return NextResponse.json({
    confirmedAgendamentos,
    finishedAgendamentos
  });
}
