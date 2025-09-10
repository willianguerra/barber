'use client';

import { TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import type { Prisma } from '@prisma/client';

const chartConfig = {
  total: {
    label: 'Agendamentos',
    color: 'hsl(var(--chart-1))'
  }
} satisfies ChartConfig;

interface AreaGraphSalesProps {
  chartData: Prisma.AgendamentoGetPayload<{
    include: {
      servico: true;
      usuario: true;
    };
  }>[];
}

export function AreaGraph({ chartData }: AreaGraphSalesProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agendamentos por Mês</CardTitle>
        <CardDescription>
          Total de agendamentos registrados nos últimos meses.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className='aspect-auto h-[310px] w-full'
        >
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{
              left: 12,
              right: 12
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey='month'
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator='dot' />}
            />
            <Area
              dataKey='total'
              type='natural'
              fill='var(--color-total)'
              fillOpacity={0.4}
              stroke='var(--color-total)'
              stackId='a'
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className='flex w-full items-start gap-2 text-sm'>
          <div className='grid gap-2'>
            <div className='flex items-center gap-2 leading-none font-medium'>
              Crescimento mensal <TrendingUp className='h-4 w-4' />
            </div>
            <div className='text-muted-foreground flex items-center gap-2 leading-none'>
              Baseado nos dados reais do sistema
            </div>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}
