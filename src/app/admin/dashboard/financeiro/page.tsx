import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertCircle, Receipt, TrendingUp, Wallet } from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import prisma from '@/lib/prisma';
import { requirePermissao } from '@/lib/auth-guards';
import { getConfiguracaoEmpresa } from '@/lib/configuracao';
import { MetricCard } from '@/features/overview/components/metric-card';
import { formatarMoeda, ROTULOS_METODO } from '@/features/overview/types';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Financeiro'
};

const PERIODOS = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: '7d', rotulo: '7 dias' },
  { valor: '30d', rotulo: '30 dias' },
  { valor: 'mes', rotulo: 'Este mês' }
] as const;

type Periodo = (typeof PERIODOS)[number]['valor'];

function intervaloDe(periodo: Periodo) {
  const agora = new Date();

  switch (periodo) {
    case 'hoje':
      return { inicio: startOfDay(agora), fim: endOfDay(agora) };
    case '7d':
      return { inicio: startOfDay(subDays(agora, 6)), fim: endOfDay(agora) };
    case 'mes':
      return { inicio: startOfMonth(agora), fim: endOfMonth(agora) };
    default:
      return { inicio: startOfDay(subDays(agora, 29)), fim: endOfDay(agora) };
  }
}

export default async function FinanceiroPage({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const session = await requirePermissao('financeiro.ver');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const params = await searchParams;
  const periodo = (
    PERIODOS.some((p) => p.valor === params.periodo) ? params.periodo : '30d'
  ) as Periodo;

  const { inicio, fim } = intervaloDe(periodo);
  const agora = new Date();
  const empresa = await getConfiguracaoEmpresa();

  const [
    hoje,
    mes,
    doPeriodo,
    pendentes,
    porMetodo,
    porProfissional,
    porServico,
    recebimentos
  ] = await Promise.all([
    prisma.pagamento.aggregate({
      _sum: { valor: true },
      where: {
        status: 'PAGO',
        pagoEm: { gte: startOfDay(agora), lte: endOfDay(agora) }
      }
    }),
    prisma.pagamento.aggregate({
      _sum: { valor: true },
      where: {
        status: 'PAGO',
        pagoEm: { gte: startOfMonth(agora), lte: endOfMonth(agora) }
      }
    }),
    prisma.pagamento.aggregate({
      _sum: { valor: true },
      _count: true,
      where: { status: 'PAGO', pagoEm: { gte: inicio, lte: fim } }
    }),
    prisma.pagamento.findMany({
      where: { status: 'PENDENTE', agendamento: { status: 'CONCLUIDO' } },
      orderBy: { criadoEm: 'asc' },
      take: 20,
      include: {
        agendamento: {
          include: {
            usuario: { select: { id: true, nome: true } },
            servico: { select: { nome: true } },
            funcionario: { select: { nome: true } }
          }
        }
      }
    }),
    prisma.pagamento.groupBy({
      by: ['metodo'],
      where: { status: 'PAGO', pagoEm: { gte: inicio, lte: fim } },
      _sum: { valor: true },
      _count: true
    }),
    prisma.agendamento.groupBy({
      by: ['funcionarioId'],
      where: { status: 'CONCLUIDO', data: { gte: inicio, lte: fim } },
      _sum: { valor: true },
      _count: { _all: true }
    }),
    prisma.agendamento.groupBy({
      by: ['servicoId'],
      where: { status: 'CONCLUIDO', data: { gte: inicio, lte: fim } },
      _sum: { valor: true },
      _count: { _all: true }
    }),
    prisma.pagamento.findMany({
      where: { status: 'PAGO', pagoEm: { gte: inicio, lte: fim } },
      orderBy: { pagoEm: 'desc' },
      take: 20,
      include: {
        agendamento: {
          include: {
            usuario: { select: { id: true, nome: true } },
            servico: { select: { nome: true } }
          }
        }
      }
    })
  ]);

  const [funcionarios, servicos] = await Promise.all([
    prisma.funcionario.findMany({
      where: { id: { in: porProfissional.map((p) => p.funcionarioId) } },
      select: { id: true, nome: true }
    }),
    prisma.servico.findMany({
      where: { id: { in: porServico.map((s) => s.servicoId) } },
      select: { id: true, nome: true }
    })
  ]);

  const totalPeriodo = Number(doPeriodo._sum.valor ?? 0);
  const totalPendente = pendentes.reduce(
    (soma, pagamento) => soma + Number(pagamento.valor),
    0
  );

  const distribuicaoMetodo = porMetodo
    .map((item) => ({
      rotulo: ROTULOS_METODO[item.metodo ?? 'NAO_INFORMADO'] ?? 'Outro',
      valor: Number(item._sum.valor ?? 0),
      quantidade: item._count
    }))
    .sort((a, b) => b.valor - a.valor);

  const moeda = empresa.moeda;

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Financeiro</h1>
            <p className='text-muted-foreground text-sm'>
              {format(inicio, "d 'de' MMM", { locale: ptBR })} —{' '}
              {format(fim, "d 'de' MMM 'de' yyyy", { locale: ptBR })}
            </p>
          </div>

          <div className='bg-muted flex gap-1 rounded-lg p-1'>
            {PERIODOS.map((opcao) => (
              <Button
                key={opcao.valor}
                size='sm'
                variant='ghost'
                asChild
                className={cn(
                  'h-8',
                  periodo === opcao.valor &&
                    'bg-background text-foreground shadow-sm'
                )}
              >
                <Link
                  href={`/admin/dashboard/financeiro?periodo=${opcao.valor}`}
                >
                  {opcao.rotulo}
                </Link>
              </Button>
            ))}
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <MetricCard
            titulo='Faturamento hoje'
            valor={formatarMoeda(Number(hoje._sum.valor ?? 0), moeda)}
            icone={Wallet}
          />
          <MetricCard
            titulo='Faturamento no mês'
            valor={formatarMoeda(Number(mes._sum.valor ?? 0), moeda)}
            icone={TrendingUp}
          />
          <MetricCard
            titulo='Recebido no período'
            valor={formatarMoeda(totalPeriodo, moeda)}
            detalhe={`${doPeriodo._count} pagamento(s)`}
            icone={Receipt}
          />
          <MetricCard
            titulo='Pendente de recebimento'
            valor={formatarMoeda(totalPendente, moeda)}
            detalhe={`${pendentes.length} atendimento(s) concluído(s)`}
            icone={AlertCircle}
            tom={pendentes.length > 0 ? 'atencao' : 'padrao'}
          />
        </div>

        <div className='grid gap-4 lg:grid-cols-3'>
          <Card>
            <CardHeader>
              <CardTitle>Por método de pagamento</CardTitle>
            </CardHeader>
            <CardContent>
              {distribuicaoMetodo.length === 0 ? (
                <p className='text-muted-foreground text-sm'>
                  Nenhum pagamento registrado no período.
                </p>
              ) : (
                <ul className='space-y-3'>
                  {distribuicaoMetodo.map((item) => {
                    const percentual =
                      totalPeriodo > 0 ? (item.valor / totalPeriodo) * 100 : 0;

                    return (
                      <li key={item.rotulo} className='space-y-1'>
                        <div className='flex items-center justify-between text-sm'>
                          <span>{item.rotulo}</span>
                          <span className='font-medium tabular-nums'>
                            {formatarMoeda(item.valor, moeda)}
                          </span>
                        </div>
                        <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
                          <div
                            className='bg-primary h-full rounded-full'
                            style={{ width: `${percentual}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por profissional</CardTitle>
            </CardHeader>
            <CardContent>
              {porProfissional.length === 0 ? (
                <p className='text-muted-foreground text-sm'>
                  Nenhum atendimento concluído no período.
                </p>
              ) : (
                <ul className='divide-border divide-y text-sm'>
                  {porProfissional
                    .map((item) => ({
                      nome:
                        funcionarios.find((f) => f.id === item.funcionarioId)
                          ?.nome ?? 'Removido',
                      valor: Number(item._sum.valor ?? 0),
                      total: item._count._all
                    }))
                    .sort((a, b) => b.valor - a.valor)
                    .map((item) => (
                      <li
                        key={item.nome}
                        className='flex items-center justify-between gap-2 py-2'
                      >
                        <span className='min-w-0 truncate'>
                          {item.nome}
                          <span className='text-muted-foreground ml-1.5 text-xs'>
                            ({item.total})
                          </span>
                        </span>
                        <span className='shrink-0 font-medium tabular-nums'>
                          {formatarMoeda(item.valor, moeda)}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por serviço</CardTitle>
            </CardHeader>
            <CardContent>
              {porServico.length === 0 ? (
                <p className='text-muted-foreground text-sm'>
                  Nenhum atendimento concluído no período.
                </p>
              ) : (
                <ul className='divide-border divide-y text-sm'>
                  {porServico
                    .map((item) => ({
                      nome:
                        servicos.find((s) => s.id === item.servicoId)?.nome ??
                        'Removido',
                      valor: Number(item._sum.valor ?? 0),
                      total: item._count._all
                    }))
                    .sort((a, b) => b.valor - a.valor)
                    .slice(0, 8)
                    .map((item) => (
                      <li
                        key={item.nome}
                        className='flex items-center justify-between gap-2 py-2'
                      >
                        <span className='min-w-0 truncate'>
                          {item.nome}
                          <span className='text-muted-foreground ml-1.5 text-xs'>
                            ({item.total})
                          </span>
                        </span>
                        <span className='shrink-0 font-medium tabular-nums'>
                          {formatarMoeda(item.valor, moeda)}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className='grid gap-4 lg:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Pagamentos pendentes</CardTitle>
              <CardDescription>
                Atendimentos concluídos sem baixa registrada.
              </CardDescription>
            </CardHeader>
            <CardContent className='p-0'>
              {pendentes.length === 0 ? (
                <p className='text-muted-foreground px-6 pb-6 text-sm'>
                  Nenhuma pendência. Tudo em dia.
                </p>
              ) : (
                <ul className='divide-border divide-y'>
                  {pendentes.map((pagamento) => (
                    <li
                      key={pagamento.id}
                      className='flex items-center justify-between gap-3 px-6 py-3 text-sm'
                    >
                      <div className='min-w-0'>
                        <Link
                          href={`/admin/dashboard/clientes/${pagamento.agendamento.usuario.id}`}
                          className='truncate font-medium hover:underline'
                        >
                          {pagamento.agendamento.usuario.nome}
                        </Link>
                        <p className='text-muted-foreground truncate text-xs'>
                          {pagamento.agendamento.servico.nome} ·{' '}
                          {format(pagamento.agendamento.data, 'dd/MM/yy')}
                        </p>
                      </div>
                      <Badge variant='secondary' className='shrink-0'>
                        {formatarMoeda(Number(pagamento.valor), moeda)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Últimos recebimentos</CardTitle>
            </CardHeader>
            <CardContent className='p-0'>
              {recebimentos.length === 0 ? (
                <p className='text-muted-foreground px-6 pb-6 text-sm'>
                  Nenhum recebimento no período.
                </p>
              ) : (
                <ul className='divide-border divide-y'>
                  {recebimentos.map((pagamento) => (
                    <li
                      key={pagamento.id}
                      className='flex items-center justify-between gap-3 px-6 py-3 text-sm'
                    >
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>
                          {pagamento.agendamento.usuario.nome}
                        </p>
                        <p className='text-muted-foreground truncate text-xs'>
                          {pagamento.agendamento.servico.nome} ·{' '}
                          {ROTULOS_METODO[pagamento.metodo ?? 'NAO_INFORMADO']}
                          {pagamento.pagoEm &&
                            ` · ${format(pagamento.pagoEm, 'dd/MM/yy')}`}
                        </p>
                      </div>
                      <span className='shrink-0 font-medium tabular-nums'>
                        {formatarMoeda(Number(pagamento.valor), moeda)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
