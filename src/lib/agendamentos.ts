import { addMinutes } from 'date-fns';
import { AgendamentoOrigem, AgendamentoStatus, Prisma } from '@prisma/client';

import prisma from '@/lib/prisma';

export const ACTIVE_AGENDAMENTO_STATUSES = [
  AgendamentoStatus.PENDENTE,
  AgendamentoStatus.CONFIRMADO
] as const;

type DbClient = typeof prisma | Prisma.TransactionClient;

interface BuildAgendamentoDataParams {
  usuarioId: string;
  funcionarioId: string;
  servicoId: string;
  data: Date | string;
  origem?: AgendamentoOrigem;
  observacao?: string | null;
}

interface AssertSlotAvailableParams {
  usuarioId: string;
  funcionarioId: string;
  inicio: Date;
  fim: Date;
  ignoreAgendamentoId?: string;
}

export async function buildAgendamentoData(
  params: BuildAgendamentoDataParams,
  db: DbClient = prisma
) {
  const inicio = new Date(params.data);

  if (Number.isNaN(inicio.getTime())) {
    throw new Error('Data do agendamento invalida');
  }

  const [usuario, funcionario, servico] = await Promise.all([
    db.usuario.findUnique({
      where: { id: params.usuarioId },
      select: { ativo: true }
    }),
    db.funcionario.findFirst({
      where: {
        id: params.funcionarioId,
        servicos: {
          some: {
            id: params.servicoId,
            ativo: true
          }
        }
      },
      select: { ativo: true }
    }),
    db.servico.findUnique({
      where: { id: params.servicoId },
      select: {
        duracao: true,
        preco: true,
        ativo: true
      }
    })
  ]);

  if (!usuario?.ativo) {
    throw new Error('Cliente inativo ou nao encontrado');
  }

  if (!funcionario?.ativo) {
    throw new Error('Profissional inativo, nao encontrado ou sem este servico');
  }

  if (!servico?.ativo) {
    throw new Error('Servico inativo ou nao encontrado');
  }

  const fim = addMinutes(inicio, servico.duracao);

  return {
    usuarioId: params.usuarioId,
    funcionarioId: params.funcionarioId,
    servicoId: params.servicoId,
    data: inicio,
    fim,
    duracaoMinutos: servico.duracao,
    valor: servico.preco,
    origem: params.origem ?? AgendamentoOrigem.CLIENTE,
    observacao: params.observacao ?? undefined
  };
}

export async function assertAgendamentoSlotAvailable(
  params: AssertSlotAvailableParams,
  db: DbClient = prisma
) {
  const whereWithoutCurrent = params.ignoreAgendamentoId
    ? {
        id: {
          not: params.ignoreAgendamentoId
        }
      }
    : {};

  const [agendamentoConflitante, bloqueioConflitante] = await Promise.all([
    db.agendamento.findFirst({
      where: {
        ...whereWithoutCurrent,
        status: {
          in: [...ACTIVE_AGENDAMENTO_STATUSES]
        },
        data: {
          lt: params.fim
        },
        fim: {
          gt: params.inicio
        },
        OR: [
          {
            funcionarioId: params.funcionarioId
          },
          {
            usuarioId: params.usuarioId
          }
        ]
      },
      select: {
        funcionarioId: true,
        usuarioId: true
      }
    }),
    db.bloqueioAgenda.findFirst({
      where: {
        funcionarioId: params.funcionarioId,
        inicio: {
          lt: params.fim
        },
        fim: {
          gt: params.inicio
        }
      },
      select: {
        id: true
      }
    })
  ]);

  if (bloqueioConflitante) {
    throw new Error('Profissional indisponivel neste horario');
  }

  if (agendamentoConflitante?.funcionarioId === params.funcionarioId) {
    throw new Error('Profissional ja possui agendamento neste horario');
  }

  if (agendamentoConflitante?.usuarioId === params.usuarioId) {
    throw new Error('Cliente ja possui agendamento neste horario');
  }
}
