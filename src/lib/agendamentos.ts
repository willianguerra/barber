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
  /** Tempo de limpeza após o atendimento; conta como ocupação. */
  intervaloApos?: number;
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
        intervaloApos: true,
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
    // Congelado no agendamento: mudar o intervalo do serviço depois não deve
    // reescrever a agenda que já foi vendida.
    intervaloApos: servico.intervaloApos,
    valor: servico.preco,
    origem: params.origem ?? AgendamentoOrigem.CLIENTE,
    observacao: params.observacao ?? undefined
  };
}

/**
 * Maior intervalo pós-atendimento que consideramos ao buscar candidatos.
 *
 * A sobreposição depende de `fim + intervaloApos`, que o Postgres não indexa.
 * Em vez de comparar isso em SQL, alargamos a janela de busca por esta margem e
 * fazemos a checagem exata em memória — o índice em `(funcionarioId, data, fim)`
 * continua sendo usado e o conjunto candidato permanece pequeno.
 */
const MARGEM_INTERVALO_MINUTOS = 120;

/** Sobreposição de intervalos semi-abertos: [início, fim). */
function sobrepoe(
  a: { inicio: Date; fim: Date },
  b: { inicio: Date; fim: Date }
) {
  return a.inicio < b.fim && b.inicio < a.fim;
}

/**
 * Garante que o horário está realmente livre.
 *
 * Deve rodar **dentro da transação que cria o agendamento** — é o que impede
 * que dois clientes marcando ao mesmo tempo levem o mesmo horário.
 *
 * Considera: outro atendimento do profissional, outro atendimento do próprio
 * cliente, bloqueios do profissional e bloqueios do estabelecimento inteiro
 * (feriado), sempre incluindo o intervalo de limpeza de cada atendimento.
 */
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

  const novo = {
    inicio: params.inicio,
    fim: addMinutes(params.fim, params.intervaloApos ?? 0)
  };

  const janelaInicio = addMinutes(params.inicio, -MARGEM_INTERVALO_MINUTOS);

  const [candidatos, bloqueioConflitante] = await Promise.all([
    db.agendamento.findMany({
      where: {
        ...whereWithoutCurrent,
        status: {
          in: [...ACTIVE_AGENDAMENTO_STATUSES]
        },
        data: {
          lt: novo.fim
        },
        fim: {
          gt: janelaInicio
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
        usuarioId: true,
        data: true,
        fim: true,
        intervaloApos: true
      }
    }),
    db.bloqueioAgenda.findFirst({
      where: {
        OR: [{ funcionarioId: params.funcionarioId }, { funcionarioId: null }],
        inicio: {
          lt: novo.fim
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

  const conflitantes = candidatos.filter((candidato) =>
    sobrepoe(novo, {
      inicio: candidato.data,
      fim: addMinutes(candidato.fim, candidato.intervaloApos)
    })
  );

  if (
    conflitantes.some(
      (candidato) => candidato.funcionarioId === params.funcionarioId
    )
  ) {
    throw new Error('Profissional ja possui agendamento neste horario');
  }

  if (
    conflitantes.some((candidato) => candidato.usuarioId === params.usuarioId)
  ) {
    throw new Error('Cliente ja possui agendamento neste horario');
  }
}
