'use client';

import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis
} from 'recharts';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';

import { formatarMoeda, type DashboardData } from '../types';

/**
 * Todas as cores vêm das CSS variables do tema (`--chart-1`…`--chart-5`), que
 * por sua vez seguem a cor principal configurada em Configurações → Aparência.
 * Nenhum hex fixo aqui — trocar a cor da barbearia repinta os gráficos junto.
 */
const CORES_SERIE = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))'
];

function EstadoVazio({ mensagem }: { mensagem: string }) {
  return (
    <div className='text-muted-foreground flex h-[260px] items-center justify-center text-center text-sm'>
      {mensagem}
    </div>
  );
}

const configFaturamento = {
  faturamento: { label: 'Faturamento', color: 'hsl(var(--chart-1))' }
} satisfies ChartConfig;

export function GraficoFaturamento({
  serie
}: {
  serie: DashboardData['serieDiaria'];
}) {
  const temDados = serie.some((ponto) => ponto.faturamento > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Faturamento por dia</CardTitle>
        <CardDescription>
          Soma dos atendimentos concluídos no período.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {temDados ? (
          <ChartContainer
            config={configFaturamento}
            className='h-[260px] w-full'
          >
            <AreaChart data={serie}>
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis
                dataKey='data'
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(valor: string) =>
                  format(parseISO(valor), 'dd/MM')
                }
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={70}
                tickFormatter={(valor: number) => formatarMoeda(valor)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(valor) =>
                      format(parseISO(String(valor)), "d 'de' MMMM", {
                        locale: ptBR
                      })
                    }
                    formatter={(valor) => formatarMoeda(Number(valor))}
                  />
                }
              />
              <Area
                dataKey='faturamento'
                type='monotone'
                fill='hsl(var(--chart-1))'
                fillOpacity={0.2}
                stroke='hsl(var(--chart-1))'
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        ) : (
          <EstadoVazio mensagem='Nenhum atendimento concluído neste período.' />
        )}
      </CardContent>
    </Card>
  );
}

const configAgendamentos = {
  agendamentos: { label: 'Agendamentos', color: 'hsl(var(--chart-1))' }
} satisfies ChartConfig;

export function GraficoAgendamentos({
  serie
}: {
  serie: DashboardData['serieDiaria'];
}) {
  const temDados = serie.some((ponto) => ponto.agendamentos > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agendamentos por dia</CardTitle>
        <CardDescription>Volume de atendimentos marcados.</CardDescription>
      </CardHeader>
      <CardContent>
        {temDados ? (
          <ChartContainer
            config={configAgendamentos}
            className='h-[260px] w-full'
          >
            <BarChart data={serie}>
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis
                dataKey='data'
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(valor: string) =>
                  format(parseISO(valor), 'dd/MM')
                }
              />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(valor) =>
                      format(parseISO(String(valor)), "d 'de' MMMM", {
                        locale: ptBR
                      })
                    }
                  />
                }
              />
              <Bar
                dataKey='agendamentos'
                fill='hsl(var(--chart-1))'
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <EstadoVazio mensagem='Nenhum agendamento neste período.' />
        )}
      </CardContent>
    </Card>
  );
}

export function GraficoServicos({
  servicos
}: {
  servicos: DashboardData['servicosMaisRealizados'];
}) {
  const dados = servicos.slice(0, 6);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Serviços mais realizados</CardTitle>
        <CardDescription>Distribuição dos atendimentos.</CardDescription>
      </CardHeader>
      <CardContent>
        {dados.length > 0 ? (
          <ChartContainer config={{}} className='h-[260px] w-full'>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey='nome' />} />
              <Pie
                data={dados}
                dataKey='total'
                nameKey='nome'
                innerRadius={55}
                outerRadius={95}
                paddingAngle={2}
              >
                {dados.map((servico, indice) => (
                  <Cell
                    key={servico.id}
                    fill={CORES_SERIE[indice % CORES_SERIE.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        ) : (
          <EstadoVazio mensagem='Nenhum serviço realizado neste período.' />
        )}

        {dados.length > 0 && (
          <ul className='mt-4 space-y-1.5'>
            {dados.map((servico, indice) => (
              <li
                key={servico.id}
                className='flex items-center justify-between gap-2 text-sm'
              >
                <span className='flex min-w-0 items-center gap-2'>
                  <span
                    aria-hidden
                    className='size-2.5 shrink-0 rounded-full'
                    style={{
                      backgroundColor: CORES_SERIE[indice % CORES_SERIE.length]
                    }}
                  />
                  <span className='truncate'>{servico.nome}</span>
                </span>
                <span className='text-muted-foreground shrink-0 tabular-nums'>
                  {servico.total}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const configProfissional = {
  valor: { label: 'Faturamento', color: 'hsl(var(--chart-1))' }
} satisfies ChartConfig;

export function GraficoProfissionais({
  profissionais
}: {
  profissionais: DashboardData['faturamentoPorProfissional'];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Faturamento por profissional</CardTitle>
        <CardDescription>Atendimentos concluídos no período.</CardDescription>
      </CardHeader>
      <CardContent>
        {profissionais.length > 0 ? (
          <ChartContainer
            config={configProfissional}
            className='h-[260px] w-full'
          >
            <BarChart data={profissionais} layout='vertical'>
              <CartesianGrid horizontal={false} strokeDasharray='3 3' />
              <XAxis
                type='number'
                tickLine={false}
                axisLine={false}
                tickFormatter={(valor: number) => formatarMoeda(valor)}
              />
              <YAxis
                type='category'
                dataKey='nome'
                tickLine={false}
                axisLine={false}
                width={110}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(valor) => formatarMoeda(Number(valor))}
                  />
                }
              />
              <Bar
                dataKey='valor'
                fill='hsl(var(--chart-1))'
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <EstadoVazio mensagem='Nenhum atendimento concluído neste período.' />
        )}
      </CardContent>
    </Card>
  );
}

const configHorarios = {
  total: { label: 'Agendamentos', color: 'hsl(var(--chart-2))' }
} satisfies ChartConfig;

export function GraficoHorarios({
  horarios
}: {
  horarios: DashboardData['horariosMaisProcurados'];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Horários mais procurados</CardTitle>
        <CardDescription>
          Onde a demanda se concentra ao longo do dia.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {horarios.length > 0 ? (
          <ChartContainer config={configHorarios} className='h-[260px] w-full'>
            <BarChart data={horarios}>
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis
                dataKey='hora'
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey='total'
                fill='hsl(var(--chart-2))'
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <EstadoVazio mensagem='Sem dados suficientes neste período.' />
        )}
      </CardContent>
    </Card>
  );
}
