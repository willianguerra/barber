'use client';

import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AreaGraph } from './area-graph';
import { BarGraph } from './bar-graph';
import { PieGraph } from './pie-graph';
import { RecentSales } from './recent-sales';
import useSWR from 'swr';
import Loading from '@/app/(barber)/loading';
import { fetcher } from '@/calendar/requests';

export default function OverViewPage() {
  const {
    data: dashboardData,
    error,
    isLoading
  } = useSWR(`/api/dashboard`, fetcher);

  if (isLoading) return <Loading />;

  if (error) return <p>Erro ao carregar os dados do dashboard.</p>;

  if (!dashboardData) {
    return <p>Carregando...</p>;
  }

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-2'>
        <div className='flex items-center justify-between space-y-2'>
          <h2 className='text-2xl font-bold tracking-tight'>
            Olá, bem-vindo de volta 👋
          </h2>
          <div className='hidden items-center space-x-2 md:flex'>
            <Button>Baixar</Button>
          </div>
        </div>
        <Tabs defaultValue='overview' className='space-y-4'>
          <TabsList>
            <TabsTrigger value='overview'>Visão Geral</TabsTrigger>
            <TabsTrigger value='analytics' disabled>
              Análises
            </TabsTrigger>
          </TabsList>
          <TabsContent value='overview' className='space-y-4'>
            <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    Receita Total
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {dashboardData.totalRevenue.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    Cadastros
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {dashboardData.subscriptions}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    Agendamentos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {dashboardData.sales}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    Ativos Agora
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {dashboardData.activeNow}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
              <div className='col-span-4'>
                <BarGraph chartData={dashboardData.barGraphData} />
              </div>
              <Card className='col-span-4 md:col-span-3'>
                <CardHeader>
                  <CardTitle>Últimas Vendas</CardTitle>
                  <CardDescription>
                    Você realizou 265 vendas neste mês.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RecentSales agendamentos={dashboardData.recentSales} />
                </CardContent>
              </Card>
              <div className='col-span-4'>
                <AreaGraph chartData={dashboardData.areaGraphData} />
              </div>
              <div className='col-span-4 md:col-span-3'>
                <PieGraph chartData={dashboardData.pieGraphData} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageContainer>
  );
}
