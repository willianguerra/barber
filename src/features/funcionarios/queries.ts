import { endOfMonth, startOfMonth, subDays } from 'date-fns';

import prisma from '@/lib/prisma';

export type FuncionarioLinha = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  cargo: string | null;
  /** Necessário na listagem: o formulário de edição reenvia o registro todo,
   *  e omitir a bio aqui a apagaria ao salvar. */
  bio: string | null;
  foto: string | null;
  cor: string;
  ativo: boolean;
  comissao: number | null;
  servicos: { id: string; nome: string }[];
  /** Quantos blocos de jornada cadastrados; 0 = herda o expediente da loja. */
  intervalosJornada: number;
  proximosAtendimentos: number;
};

/** Lista para a gestão — inclui inativos, para poder reativar. */
export async function listarFuncionarios(): Promise<FuncionarioLinha[]> {
  const agora = new Date();

  const [funcionarios, proximos] = await Promise.all([
    prisma.funcionario.findMany({
      orderBy: [{ ativo: 'desc' }, { ordem: 'asc' }, { nome: 'asc' }],
      include: {
        servicos: {
          where: { ativo: true },
          select: { id: true, nome: true },
          orderBy: { nome: 'asc' }
        },
        _count: { select: { disponibilidades: true } }
      }
    }),
    prisma.agendamento.groupBy({
      by: ['funcionarioId'],
      where: {
        status: { in: ['PENDENTE', 'CONFIRMADO'] },
        data: { gte: agora }
      },
      _count: { _all: true }
    })
  ]);

  const contagem = new Map(
    proximos.map((item) => [item.funcionarioId, item._count._all])
  );

  return funcionarios.map((funcionario) => ({
    id: funcionario.id,
    nome: funcionario.nome,
    email: funcionario.email,
    telefone: funcionario.telefone,
    cargo: funcionario.cargo,
    bio: funcionario.bio,
    foto: funcionario.foto,
    cor: funcionario.cor,
    ativo: funcionario.ativo,
    comissao: funcionario.comissao ? Number(funcionario.comissao) : null,
    servicos: funcionario.servicos,
    intervalosJornada: funcionario._count.disponibilidades,
    proximosAtendimentos: contagem.get(funcionario.id) ?? 0
  }));
}

/** Perfil completo: dados, jornada, bloqueios, métricas e avaliações. */
export async function obterFuncionario(id: string) {
  const funcionario = await prisma.funcionario.findUnique({
    where: { id },
    include: {
      servicos: { select: { id: true, nome: true } },
      disponibilidades: {
        orderBy: [{ diaSemana: 'asc' }, { inicio: 'asc' }]
      },
      googleCalendar: {
        select: { ativo: true, googleEmail: true, ultimaSync: true }
      }
    }
  });

  if (!funcionario) {
    return null;
  }

  const agora = new Date();
  const inicioMes = startOfMonth(agora);
  const fimMes = endOfMonth(agora);

  const [
    concluidosMes,
    faturamentoMes,
    concluidos30d,
    proximos,
    avaliacoes,
    ultimasAvaliacoes,
    bloqueios,
    cancelamentos,
    faltas
  ] = await Promise.all([
    prisma.agendamento.count({
      where: {
        funcionarioId: id,
        status: 'CONCLUIDO',
        data: { gte: inicioMes, lte: fimMes }
      }
    }),
    prisma.agendamento.aggregate({
      where: {
        funcionarioId: id,
        status: 'CONCLUIDO',
        data: { gte: inicioMes, lte: fimMes }
      },
      _sum: { valor: true }
    }),
    prisma.agendamento.aggregate({
      where: {
        funcionarioId: id,
        status: 'CONCLUIDO',
        data: { gte: subDays(agora, 30) }
      },
      _sum: { duracaoMinutos: true },
      _count: { _all: true }
    }),
    prisma.agendamento.findMany({
      where: {
        funcionarioId: id,
        status: { in: ['PENDENTE', 'CONFIRMADO'] },
        data: { gte: agora }
      },
      orderBy: { data: 'asc' },
      take: 10,
      include: {
        usuario: { select: { id: true, nome: true, telefone: true } },
        servico: { select: { nome: true } }
      }
    }),
    prisma.avaliacao.aggregate({
      where: { funcionarioId: id },
      _avg: { nota: true },
      _count: { _all: true }
    }),
    prisma.avaliacao.findMany({
      where: { funcionarioId: id },
      orderBy: { criadoEm: 'desc' },
      take: 5,
      include: { usuario: { select: { nome: true } } }
    }),
    prisma.bloqueioAgenda.findMany({
      where: { funcionarioId: id, fim: { gte: agora } },
      orderBy: { inicio: 'asc' },
      take: 20
    }),
    prisma.agendamento.count({
      where: {
        funcionarioId: id,
        status: 'CANCELADO',
        data: { gte: subDays(agora, 30) }
      }
    }),
    prisma.agendamento.count({
      where: {
        funcionarioId: id,
        status: 'NAO_COMPARECEU',
        data: { gte: subDays(agora, 30) }
      }
    })
  ]);

  // Ocupação: minutos atendidos ÷ minutos disponíveis na jornada, em 30 dias.
  const minutosSemana = funcionario.disponibilidades.reduce(
    (total, intervalo) => {
      const [hi, mi] = intervalo.inicio.split(':').map(Number);
      const [hf, mf] = intervalo.fim.split(':').map(Number);
      return total + (hf * 60 + mf - (hi * 60 + mi));
    },
    0
  );

  const minutosDisponiveis30d = (minutosSemana * 30) / 7;
  const minutosAtendidos = concluidos30d._sum.duracaoMinutos ?? 0;

  return {
    funcionario: {
      id: funcionario.id,
      nome: funcionario.nome,
      email: funcionario.email,
      telefone: funcionario.telefone,
      cargo: funcionario.cargo,
      bio: funcionario.bio,
      foto: funcionario.foto,
      cor: funcionario.cor,
      ativo: funcionario.ativo,
      comissao: funcionario.comissao ? Number(funcionario.comissao) : null,
      servicoIds: funcionario.servicos.map((s) => s.id),
      servicos: funcionario.servicos,
      googleCalendar: funcionario.googleCalendar
    },
    jornada: funcionario.disponibilidades.map((intervalo) => ({
      diaSemana: intervalo.diaSemana,
      inicio: intervalo.inicio,
      fim: intervalo.fim
    })),
    bloqueios: bloqueios.map((bloqueio) => ({
      id: bloqueio.id,
      inicio: bloqueio.inicio.toISOString(),
      fim: bloqueio.fim.toISOString(),
      tipo: bloqueio.tipo,
      motivo: bloqueio.motivo
    })),
    metricas: {
      atendimentosMes: concluidosMes,
      faturamentoMes: Number(faturamentoMes._sum.valor ?? 0),
      atendimentos30d: concluidos30d._count._all,
      cancelamentos30d: cancelamentos,
      faltas30d: faltas,
      ocupacao:
        minutosDisponiveis30d > 0
          ? Math.min(100, (minutosAtendidos / minutosDisponiveis30d) * 100)
          : null,
      notaMedia:
        avaliacoes._count._all > 0 ? Number(avaliacoes._avg.nota) : null,
      totalAvaliacoes: avaliacoes._count._all
    },
    proximosAtendimentos: proximos.map((agendamento) => ({
      id: agendamento.id,
      data: agendamento.data.toISOString(),
      status: agendamento.status,
      valor: Number(agendamento.valor),
      cliente: agendamento.usuario,
      servico: agendamento.servico.nome
    })),
    avaliacoes: ultimasAvaliacoes.map((avaliacao) => ({
      id: avaliacao.id,
      nota: avaliacao.nota,
      comentario: avaliacao.comentario,
      cliente: avaliacao.usuario.nome,
      criadoEm: avaliacao.criadoEm.toISOString()
    }))
  };
}

export async function listarServicosAtivos() {
  return prisma.servico.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    select: { id: true, nome: true }
  });
}
