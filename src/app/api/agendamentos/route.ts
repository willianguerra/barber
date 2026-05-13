import type { IEvent } from '@/calendar/interfaces';
import {
  ACTIVE_AGENDAMENTO_STATUSES,
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { forbiddenResponse, requireAdminSession } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { AgendamentoOrigem } from '@prisma/client';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const AgendamentoSchema = z.object({
  usuarioId: z.string().min(1),
  funcionarioId: z.string().min(1),
  servicoId: z.string().min(1),
  data: z.coerce.date()
});

export async function GET() {
  const session = await requireAdminSession();

  if (!session) {
    return forbiddenResponse();
  }

  const agendamentos = await prisma.agendamento.findMany({
    where: {
      status: {
        in: [...ACTIVE_AGENDAMENTO_STATUSES]
      }
    },
    include: {
      usuario: {
        select: {
          id: true,
          nome: true
        }
      },
      funcionario: {
        select: {
          id: true,
          nome: true
        }
      },
      servico: {
        select: {
          id: true,
          nome: true,
          color: true,
          duracao: true,
          preco: true
        }
      }
    }
  });

  const events = agendamentos.map((ag) => {
    const start = ag.data;
    const end = ag.fim;

    return {
      id: ag.id,
      title: `${ag.servico.nome} - ${ag.usuario.nome}`,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      color: ag.servico.color,
      usuario: {
        id: ag.usuario.id,
        nome: ag.usuario.nome
      },
      funcionario: {
        id: ag.funcionario.id,
        nome: ag.funcionario.nome
      },
      servico: {
        id: ag.servico.id,
        nome: ag.servico.nome,
        color: ag.servico.color,
        duracao: ag.servico.duracao,
        preco: ag.servico.preco.toNumber()
      }
    } as IEvent;
  });

  return NextResponse.json(events);
}

export async function POST(req: Request) {
  const session = await requireAdminSession();

  if (!session) {
    return forbiddenResponse();
  }

  const parsed = AgendamentoSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Dados do agendamento invalidos.' },
      { status: 400 }
    );
  }

  try {
    const agendamento = await prisma.$transaction(async (tx) => {
      const agendamentoData = await buildAgendamentoData(
        {
          ...parsed.data,
          origem: AgendamentoOrigem.ADMIN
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

      const created = await tx.agendamento.create({
        data: agendamentoData
      });

      await tx.pagamento.create({
        data: {
          agendamentoId: created.id,
          valor: agendamentoData.valor
        }
      });

      return created;
    });

    return NextResponse.json(agendamento, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Erro ao criar agendamento.'
      },
      { status: 409 }
    );
  }
}
