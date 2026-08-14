'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  Receipt,
  TrendingUp,
  UserPlus,
  UserX,
  Wallet
} from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetcher } from '@/calendar/requests';
import { cn } from '@/lib/utils';

import {
  formatarMoeda,
  type DashboardData,
  type PeriodoDashboard
} from '../types';
import { MetricCard, MetricCardSkeleton } from './metric-card';
import { ProximosAtendimentos } from './proximos-atendimentos';
import {
  GraficoAgendamentos,
  GraficoFaturamento,
  GraficoHorarios,
  GraficoProfissionais,
  GraficoServicos
} from './graficos';

const PERIODOS: { valor: PeriodoDashboard; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: '7d', rotulo: '7 dias' },
  { valor: '30d', rotulo: '30 dias' },
  { valor: 'mes', rotulo: 'Este mês' }
];

export default function OverViewPage() {
  const [periodo, setPeriodo] = useState<PeriodoDashboard>('30d');

  const { data, error, isLoading } = useSWR<DashboardData>(
    `/api/dashboard?periodo=${periodo}`,
    fetcher,
    { keepPreviousData: true }
  );

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
            <p className='text-muted-foreground text-sm'>
              O resumo do dia e do período selecionado.
            </p>
          </div>

          <div
            role='group'
            aria-label='Período'
            className='bg-muted flex gap-1 rounded-lg p-1'
          >
            {PERIODOS.map((opcao) => (
              <Button
                key={opcao.valor}
                type='button'
                size='sm'
                variant='ghost'
                aria-pressed={periodo === opcao.valor}
                onClick={() => setPeriodo(opcao.valor)}
                className={cn(
                  'h-8',
                  periodo === opcao.valor &&
                    'bg-background text-foreground shadow-sm'
                )}
              >
                {opcao.rotulo}
              </Button>
            ))}
          </div>
        </div>

        {error && (
          <div className='border-destructive/40 bg-destructive/10 flex items-center gap-3 rounded-lg border p-4 text-sm'>
            <AlertTriangle className='text-destructive size-5 shrink-0' />
            <span>
              Não foi possível carregar as métricas. Recarregue a página para
              tentar novamente.
            </span>
          </div>
        )}

        {isLoading && !data ? (
          <EsqueletoDashboard />
        ) : data ? (
          <>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <MetricCard
                titulo='Faturamento hoje'
                valor={formatarMoeda(data.cards.faturamentoHoje)}
                icone={Wallet}
              />
              <MetricCard
                titulo='Faturamento no mês'
                valor={formatarMoeda(data.cards.faturamentoMes)}
                icone={TrendingUp}
              />
              <MetricCard
                titulo='Agendamentos hoje'
                valor={String(data.cards.agendamentosHoje)}
                detalhe={`${data.cards.agendamentosMes} no mês`}
                icone={CalendarDays}
              />
              <MetricCard
                titulo='Ticket médio'
                valor={formatarMoeda(data.cards.ticketMedio)}
                detalhe='No período selecionado'
                icone={Receipt}
              />
            </div>

            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <MetricCard
                titulo='Novos clientes'
                valor={String(data.cards.novosClientes)}
                detalhe='No período selecionado'
                icone={UserPlus}
              />
              <MetricCard
                titulo='Cancelamentos'
                valor={String(data.cards.cancelamentos)}
                detalhe='No período selecionado'
                icone={CalendarRange}
                tom={data.cards.cancelamentos > 0 ? 'atencao' : 'padrao'}
              />
              <MetricCard
                titulo='Não comparecimentos'
                valor={String(data.cards.faltas)}
                detalhe='No período selecionado'
                icone={UserX}
                tom={data.cards.faltas > 0 ? 'atencao' : 'padrao'}
              />
              <MetricCard
                titulo='Pagamentos pendentes'
                valor={formatarMoeda(data.cards.pagamentosPendentes.total)}
                detalhe={`${data.cards.pagamentosPendentes.quantidade} atendimento(s) concluído(s) sem baixa`}
                icone={AlertTriangle}
                tom={
                  data.cards.pagamentosPendentes.quantidade > 0
                    ? 'atencao'
                    : 'padrao'
                }
              />
            </div>

            <div className='grid gap-4 lg:grid-cols-2'>
              <GraficoFaturamento serie={data.serieDiaria} />
              <ProximosAtendimentos atendimentos={data.proximosAtendimentos} />
            </div>

            <div className='grid gap-4 lg:grid-cols-2'>
              <GraficoAgendamentos serie={data.serieDiaria} />
              <GraficoServicos servicos={data.servicosMaisRealizados} />
            </div>

            <div className='grid gap-4 lg:grid-cols-2'>
              <GraficoProfissionais
                profissionais={data.faturamentoPorProfissional}
              />
              <GraficoHorarios horarios={data.horariosMaisProcurados} />
            </div>
          </>
        ) : null}
      </div>
    </PageContainer>
  );
}

function EsqueletoDashboard() {
  return (
    <div className='space-y-6'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, indice) => (
          <MetricCardSkeleton key={indice} />
        ))}
      </div>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, indice) => (
          <MetricCardSkeleton key={indice} />
        ))}
      </div>
      <div className='grid gap-4 lg:grid-cols-2'>
        <Skeleton className='h-[360px] rounded-xl' />
        <Skeleton className='h-[360px] rounded-xl' />
      </div>
    </div>
  );
}
