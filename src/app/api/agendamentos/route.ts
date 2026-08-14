import type { IEvent } from '@/calendar/interfaces';
import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { assertHorarioDentroDasRegras } from '@/lib/disponibilidade';
import { aposCriarAgendamento } from '@/lib/agendamentos-efeitos';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { forbiddenResponse, requirePermissao } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { AgendamentoOrigem, AgendamentoStatus } from '@prisma/client';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const AgendamentoSchema = z.object({
  usuarioId: z.string().min(1),
  funcionarioId: z.string().min(1),
  servicoId: z.string().min(1),
  data: z.coerce.date()
});

export async function GET() {
  const session = await requirePermissao('agenda.ver');

  if (!session) {
    return forbiddenResponse();
  }

  const agendamentos = await prisma.agendamento.findMany({
    where: {
      // Concluído e falta continuam na agenda: é ali que a recepção registra o
      // pagamento depois do atendimento. Só cancelado sai da grade.
      status: { not: AgendamentoStatus.CANCELADO }
    },
    include: {
      pagamento: {
        select: {
          status: true,
          metodo: true
        }
      },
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
      status: ag.status,
      valor: ag.valor.toNumber(),
      pagamento: ag.pagamento
        ? { status: ag.pagamento.status, metodo: ag.pagamento.metodo }
        : null,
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
  const session = await requirePermissao('agendamento.criar');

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

      // Admin e recepção agendam por telefone, então a antecedência mínima
      // (que existe para o fluxo público) não se aplica — mas o expediente sim.
      await assertHorarioDentroDasRegras(
        {
          funcionarioId: agendamentoData.funcionarioId,
          inicio: agendamentoData.data,
          duracaoMinutos: agendamentoData.duracaoMinutos,
          ignorarAntecedencia: true
        },
        tx
      );

      await assertAgendamentoSlotAvailable(
        {
          funcionarioId: agendamentoData.funcionarioId,
          usuarioId: agendamentoData.usuarioId,
          inicio: agendamentoData.data,
          fim: agendamentoData.fim,
          intervaloApos: agendamentoData.intervaloApos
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

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'agendamento.criado',
      entidade: 'Agendamento',
      entidadeId: agendamento.id,
      detalhes: { origem: 'painel' }
    });

    await aposCriarAgendamento(agendamento.id);

    return NextResponse.json(agendamento, { status: 201 });
  } catch (error) {
    // As validações de domínio lançam `Error` com mensagem escrita para o
    // usuário ("Profissional já possui agendamento neste horário"). Qualquer
    // outra coisa — Prisma, rede — vira mensagem genérica: detalhe de banco
    // não vai para o cliente.
    const conflito = error instanceof Error && error.name === 'Error';

    logger.error('Falha ao criar agendamento pelo painel', {
      userId: session.user.id,
      erro: error
    });

    return NextResponse.json(
      {
        error: conflito
          ? (error as Error).message
          : 'Não foi possível criar o agendamento. Tente novamente.'
      },
      { status: conflito ? 409 : 500 }
    );
  }
}
