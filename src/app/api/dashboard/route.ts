import { NextResponse } from 'next/server';
import {
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  subDays,
  eachDayOfInterval,
  format
} from 'date-fns';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { forbiddenResponse, requirePermissao } from '@/lib/auth-guards';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { logger } from '@/lib/logger';

/**
 * Métricas do painel, todas calculadas a partir de dados reais.
 *
 * O período é escolhido pelo usuário; "hoje" e "mês" seguem sempre o calendário
 * porque são as duas perguntas que o dono da barbearia faz todo dia,
 * independentemente do filtro selecionado.
 */

const querySchema = z.object({
  periodo: z.enum(['hoje', '7d', '30d', 'mes', 'personalizado']).default('30d'),
  de: z.string().optional(),
  ate: z.string().optional()
});

function resolverIntervalo(params: z.infer<typeof querySchema>) {
  const agora = new Date();

  switch (params.periodo) {
    case 'hoje':
      return { inicio: startOfDay(agora), fim: endOfDay(agora) };
    case '7d':
      return { inicio: startOfDay(subDays(agora, 6)), fim: endOfDay(agora) };
    case 'mes':
      return { inicio: startOfMonth(agora), fim: endOfMonth(agora) };
    case 'personalizado': {
      const inicio = params.de ? new Date(params.de) : subDays(agora, 29);
      const fim = params.ate ? new Date(params.ate) : agora;

      // Datas inválidas caem no padrão de 30 dias em vez de quebrar a tela.
      if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
        return { inicio: startOfDay(subDays(agora, 29)), fim: endOfDay(agora) };
      }

      return { inicio: startOfDay(inicio), fim: endOfDay(fim) };
    }
    default:
      return { inicio: startOfDay(subDays(agora, 29)), fim: endOfDay(agora) };
  }
}

export async function GET(req: Request) {
  const session = await requirePermissao('dashboard.ver');

  if (!session) {
    return forbiddenResponse();
  }

  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse({
    periodo: searchParams.get('periodo') ?? undefined,
    de: searchParams.get('de') ?? undefined,
    ate: searchParams.get('ate') ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Período inválido.' }, { status: 400 });
  }

  const { inicio, fim } = resolverIntervalo(parsed.data);
  const agora = new Date();
  const hoje = { gte: startOfDay(agora), lte: endOfDay(agora) };
  const mes = { gte: startOfMonth(agora), lte: endOfMonth(agora) };

  try {
    const [
      faturamentoHoje,
      faturamentoMes,
      faturamentoPeriodo,
      agendamentosHoje,
      agendamentosMes,
      novosClientes,
      cancelamentos,
      faltas,
      pagamentosPendentes,
      concluidosPeriodo,
      porServico,
      porFuncionario,
      porMetodo,
      agendamentosPeriodo,
      proximos
    ] = await Promise.all([
      prisma.pagamento.aggregate({
        _sum: { valor: true },
        where: { status: 'PAGO', pagoEm: hoje }
      }),
      prisma.pagamento.aggregate({
        _sum: { valor: true },
        where: { status: 'PAGO', pagoEm: mes }
      }),
      prisma.pagamento.aggregate({
        _sum: { valor: true },
        _count: true,
        where: { status: 'PAGO', pagoEm: { gte: inicio, lte: fim } }
      }),
      prisma.agendamento.count({
        where: {
          status: { notIn: ['CANCELADO'] },
          data: hoje
        }
      }),
      prisma.agendamento.count({
        where: {
          status: { notIn: ['CANCELADO'] },
          data: mes
        }
      }),
      prisma.usuario.count({
        where: { role: 'cliente', criadoEm: { gte: inicio, lte: fim } }
      }),
      prisma.agendamento.count({
        where: { status: 'CANCELADO', data: { gte: inicio, lte: fim } }
      }),
      prisma.agendamento.count({
        where: { status: 'NAO_COMPARECEU', data: { gte: inicio, lte: fim } }
      }),
      prisma.pagamento.aggregate({
        _sum: { valor: true },
        _count: true,
        where: {
          status: 'PENDENTE',
          agendamento: { status: 'CONCLUIDO' }
        }
      }),
      prisma.agendamento.count({
        where: { status: 'CONCLUIDO', data: { gte: inicio, lte: fim } }
      }),
      prisma.agendamento.groupBy({
        by: ['servicoId'],
        where: {
          status: { notIn: ['CANCELADO'] },
          data: { gte: inicio, lte: fim }
        },
        _count: { servicoId: true },
        _sum: { valor: true }
      }),
      prisma.agendamento.groupBy({
        by: ['funcionarioId'],
        where: {
          status: 'CONCLUIDO',
          data: { gte: inicio, lte: fim }
        },
        _count: { funcionarioId: true },
        _sum: { valor: true }
      }),
      prisma.pagamento.groupBy({
        by: ['metodo'],
        where: { status: 'PAGO', pagoEm: { gte: inicio, lte: fim } },
        _sum: { valor: true },
        _count: true
      }),
      prisma.agendamento.findMany({
        where: {
          status: { notIn: ['CANCELADO'] },
          data: { gte: inicio, lte: fim }
        },
        select: { data: true, valor: true, status: true }
      }),
      prisma.agendamento.findMany({
        where: {
          status: { in: [...ACTIVE_AGENDAMENTO_STATUSES] },
          data: { gte: agora }
        },
        orderBy: { data: 'asc' },
        take: 8,
        include: {
          usuario: {
            select: { id: true, nome: true, foto: true, telefone: true }
          },
          funcionario: { select: { id: true, nome: true } },
          servico: { select: { id: true, nome: true, color: true } }
        }
      })
    ]);

    // Série diária: preenche os dias sem movimento com zero, senão o gráfico
    // "pula" datas e dá a impressão de que houve atendimento todo dia.
    const dias = eachDayOfInterval({ start: inicio, end: fim });
    const porDia = new Map(
      dias.map((dia) => [
        format(dia, 'yyyy-MM-dd'),
        { data: format(dia, 'yyyy-MM-dd'), agendamentos: 0, faturamento: 0 }
      ])
    );

    const porHora = new Map<number, number>();

    agendamentosPeriodo.forEach((agendamento) => {
      const chave = format(agendamento.data, 'yyyy-MM-dd');
      const registro = porDia.get(chave);

      if (registro) {
        registro.agendamentos += 1;
        if (agendamento.status === 'CONCLUIDO') {
          registro.faturamento += Number(agendamento.valor);
        }
      }

      const hora = agendamento.data.getHours();
      porHora.set(hora, (porHora.get(hora) ?? 0) + 1);
    });

    const [servicos, funcionarios] = await Promise.all([
      prisma.servico.findMany({
        where: { id: { in: porServico.map((s) => s.servicoId) } },
        select: { id: true, nome: true, color: true }
      }),
      prisma.funcionario.findMany({
        where: { id: { in: porFuncionario.map((f) => f.funcionarioId) } },
        select: { id: true, nome: true, cor: true }
      })
    ]);

    const receitaPeriodo = Number(faturamentoPeriodo._sum.valor ?? 0);

    return NextResponse.json({
      periodo: { inicio: inicio.toISOString(), fim: fim.toISOString() },
      cards: {
        faturamentoHoje: Number(faturamentoHoje._sum.valor ?? 0),
        faturamentoMes: Number(faturamentoMes._sum.valor ?? 0),
        faturamentoPeriodo: receitaPeriodo,
        agendamentosHoje,
        agendamentosMes,
        ticketMedio:
          faturamentoPeriodo._count > 0
            ? receitaPeriodo / faturamentoPeriodo._count
            : 0,
        novosClientes,
        cancelamentos,
        faltas,
        concluidos: concluidosPeriodo,
        pagamentosPendentes: {
          total: Number(pagamentosPendentes._sum.valor ?? 0),
          quantidade: pagamentosPendentes._count
        }
      },
      serieDiaria: Array.from(porDia.values()),
      horariosMaisProcurados: Array.from(porHora.entries())
        .map(([hora, total]) => ({
          hora: `${String(hora).padStart(2, '0')}:00`,
          total
        }))
        .sort((a, b) => a.hora.localeCompare(b.hora)),
      servicosMaisRealizados: porServico
        .map((item) => {
          const servico = servicos.find((s) => s.id === item.servicoId);
          return {
            id: item.servicoId,
            nome: servico?.nome ?? 'Serviço removido',
            color: servico?.color ?? 'gray',
            total: item._count.servicoId,
            valor: Number(item._sum.valor ?? 0)
          };
        })
        .sort((a, b) => b.total - a.total),
      faturamentoPorProfissional: porFuncionario
        .map((item) => {
          const funcionario = funcionarios.find(
            (f) => f.id === item.funcionarioId
          );
          return {
            id: item.funcionarioId,
            nome: funcionario?.nome ?? 'Profissional removido',
            cor: funcionario?.cor ?? 'blue',
            total: item._count.funcionarioId,
            valor: Number(item._sum.valor ?? 0)
          };
        })
        .sort((a, b) => b.valor - a.valor),
      porMetodoPagamento: porMetodo.map((item) => ({
        metodo: item.metodo ?? 'NAO_INFORMADO',
        total: Number(item._sum.valor ?? 0),
        quantidade: item._count
      })),
      proximosAtendimentos: proximos.map((agendamento) => ({
        id: agendamento.id,
        data: agendamento.data.toISOString(),
        status: agendamento.status,
        valor: Number(agendamento.valor),
        cliente: {
          id: agendamento.usuario.id,
          nome: agendamento.usuario.nome,
          foto: agendamento.usuario.foto,
          telefone: agendamento.usuario.telefone
        },
        funcionario: agendamento.funcionario,
        servico: agendamento.servico
      }))
    });
  } catch (erro) {
    logger.error('Falha ao montar métricas do dashboard', {
      userId: session.user.id,
      erro
    });
    return NextResponse.json(
      { error: 'Não foi possível carregar as métricas.' },
      { status: 500 }
    );
  }
}
