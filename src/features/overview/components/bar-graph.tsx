'use client';

import * as React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

type BarGraphDataItem = {
  date: string;
  total: number;
};

type BarGraphProps = {
  chartData: BarGraphDataItem[];
  title?: string;
  description?: string;
};

export function BarGraph({
  chartData,
  title = 'Atendimentos por Dia',
  description = 'Últimos 3 meses'
}: BarGraphProps) {
  const totalAtendimentos = React.useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.total, 0);
  }, [chartData]);

  return (
    <Card className='flex flex-col'>
      <CardHeader className='items-center pb-0'>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className='flex-1 pb-0'>
        <ChartContainer config={{}} className='h-[300px] w-full'>
          <BarChart data={chartData}>
            <CartesianGrid vertical={false} strokeDasharray='3 3' />
            <XAxis
              dataKey='nome' // ou "funcionario", dependendo da sua chave
              tickLine={false}
              axisLine={false}
            />
            <YAxis tickLine={false} axisLine={false} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  nameKey='total'
                  labelFormatter={(value) =>
                    new Date(value).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })
                  }
                />
              }
            />
            <Bar
              dataKey='total'
              fill='hsl(var(--chart-1))'
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className='flex-col gap-1 text-sm'>
        <div className='text-base font-medium'>
          {totalAtendimentos.toLocaleString()} atendimentos no total
        </div>
        <div className='text-muted-foreground'>
          Dados acumulados dos últimos 3 meses
        </div>
      </CardFooter>
    </Card>
  );
}
