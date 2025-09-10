import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { startOfDay, endOfDay, subMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { tailwindColors } from '@/calendar/types';

export async function GET() {
  const [
    totalRevenue,
    subscriptions,
    sales,
    activeNow,
    recentSales,
    agendamentos
  ] = await Promise.all([
    prisma.pagamento.aggregate({
      _sum: {
        valor: true
      },
      where: {
        status: 'PENDENTE'
      }
    }),
    prisma.usuario.count(),
    prisma.agendamento.count({
      where: {
        status: 'PENDENTE'
      }
    }),
    prisma.agendamento.count({
      where: {
        status: 'PENDENTE',
        data: {
          gte: startOfDay(new Date()),
          lte: endOfDay(new Date())
        }
      }
    }),
    prisma.agendamento.findMany({
      orderBy: {
        data: 'desc'
      },
      include: {
        usuario: true,
        servico: true,
        funcionario: true
      },
      take: 5
    }),
    prisma.agendamento.findMany({
      where: {
        data: {
          gte: subMonths(new Date(), 6)
        }
      },
      select: {
        data: true
      }
    })
  ]);

  // Contagem com chave 'yyyy-MM' para ordenar
  const countPorMes = new Map<string, { monthLabel: string; total: number }>();

  agendamentos.forEach(({ data }) => {
    const mesChave = format(data, 'yyyy-MM');
    const mesLabel = format(data, 'MMMM', { locale: ptBR }); // mês em pt-br, ex: 'julho'
    if (!countPorMes.has(mesChave)) {
      countPorMes.set(mesChave, { monthLabel: mesLabel, total: 0 });
    }
    countPorMes.get(mesChave)!.total += 1;
  });

  // Ordena pelas chaves (anos-meses) para manter ordem cronológica
  const areaGraphData = Array.from(countPorMes.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, { monthLabel, total }]) => ({
      month: monthLabel,
      total
    }));

  const servicosCount = await prisma.agendamento.groupBy({
    by: ['servicoId'],
    where: {
      data: {
        gte: subMonths(new Date(), 6)
      }
    },
    _count: {
      servicoId: true
    }
  });

  // Buscar os nomes dos serviços
  const servicosIds = servicosCount.map((s) => s.servicoId);
  const servicos = await prisma.servico.findMany({
    where: {
      id: {
        in: servicosIds
      }
    }
  });

  const pieGraphData = servicosCount.map((sc) => {
    const servico = servicos.find((s) => s.id === sc.servicoId);
    const colorKey = servico?.color ?? 'gray';

    return {
      servico: servico?.nome ?? 'Desconhecido',
      total: sc._count.servicoId,
      fill: tailwindColors[colorKey] ?? '#6B7280' // fallback: gray-500
    };
  });

  const agendamentosPorFuncionario = await prisma.agendamento.groupBy({
    by: ['funcionarioId'],
    where: {
      data: {
        gte: subMonths(new Date(), 6)
      }
    },
    _count: {
      funcionarioId: true
    }
  });

  const funcionariosIds = agendamentosPorFuncionario.map(
    (f) => f.funcionarioId
  );
  const funcionarios = await prisma.funcionario.findMany({
    where: {
      id: { in: funcionariosIds }
    }
  });

  const barGraphData = agendamentosPorFuncionario.map((af) => {
    const funcionario = funcionarios.find((f) => f.id === af.funcionarioId);
    return {
      nome: funcionario?.nome ?? 'Desconhecido',
      total: af._count.funcionarioId
    };
  });

  return NextResponse.json({
    totalRevenue: totalRevenue._sum.valor || 0,
    subscriptions,
    sales,
    activeNow,
    recentSales,
    areaGraphData,
    pieGraphData,
    barGraphData
  });
}
