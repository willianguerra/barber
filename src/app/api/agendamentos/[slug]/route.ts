import {
  forbiddenResponse,
  isAdminSession,
  requireSession,
  unauthorizedResponse
} from '@/lib/auth-guards';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { serializeAgendamento } from '@/lib/client-serializers';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await requireSession();
  const { slug } = await params;

  if (!session) {
    return unauthorizedResponse();
  }

  if (!slug) {
    return NextResponse.json(
      { error: 'ID de usuario e obrigatorio' },
      { status: 400 }
    );
  }

  if (!isAdminSession(session) && session.user.id !== slug) {
    return forbiddenResponse();
  }

  const [confirmedAgendamentos, finishedAgendamentos] = await Promise.all([
    prisma.agendamento.findMany({
      where: {
        usuarioId: slug,
        status: {
          in: [...ACTIVE_AGENDAMENTO_STATUSES]
        },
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
        status: {
          not: 'CANCELADO'
        },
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
    confirmedAgendamentos: confirmedAgendamentos.map((agendamento) =>
      serializeAgendamento(agendamento)
    ),
    finishedAgendamentos: finishedAgendamentos.map((agendamento) =>
      serializeAgendamento(agendamento)
    )
  });
}
