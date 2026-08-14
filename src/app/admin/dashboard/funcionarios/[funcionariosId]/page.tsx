import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowLeft,
  CalendarCheck,
  Gauge,
  Star,
  TrendingUp,
  XCircle
} from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { requirePermissao } from '@/lib/auth-guards';
import { iniciais } from '@/lib/images';
import { tailwindColors } from '@/calendar/types';
import {
  listarServicosAtivos,
  obterFuncionario
} from '@/features/funcionarios/queries';
import { FuncionarioFormDialog } from '@/features/funcionarios/components/funcionario-form-dialog';
import { JornadaForm } from '@/features/funcionarios/components/jornada-form';
import { BloqueiosCard } from '@/features/funcionarios/components/bloqueios-card';
import { FotoUpload } from '@/components/foto-upload';
import { MetricCard } from '@/features/overview/components/metric-card';
import { formatarMoeda, ROTULOS_STATUS } from '@/features/overview/types';

export const metadata: Metadata = {
  title: 'Profissional'
};

export default async function FuncionarioPage({
  params
}: {
  params: Promise<{ funcionariosId: string }>;
}) {
  const session = await requirePermissao('profissional.gerenciar');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const { funcionariosId } = await params;
  const [dados, servicos] = await Promise.all([
    obterFuncionario(funcionariosId),
    listarServicosAtivos()
  ]);

  if (!dados) {
    notFound();
  }

  const {
    funcionario,
    jornada,
    bloqueios,
    metricas,
    proximosAtendimentos,
    avaliacoes
  } = dados;

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div>
          <Button variant='ghost' size='sm' asChild className='mb-2 -ml-2'>
            <Link href='/admin/dashboard/funcionarios'>
              <ArrowLeft className='mr-1.5 size-4' />
              Profissionais
            </Link>
          </Button>

          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <Avatar className='size-14'>
                <AvatarImage src={funcionario.foto ?? undefined} />
                <AvatarFallback className='text-lg'>
                  {iniciais(funcionario.nome)}
                </AvatarFallback>
              </Avatar>

              <div className='space-y-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span
                    aria-hidden
                    className='size-3 rounded-full'
                    style={{
                      backgroundColor:
                        tailwindColors[funcionario.cor] ?? '#6B7280'
                    }}
                  />
                  <h1 className='text-2xl font-bold tracking-tight'>
                    {funcionario.nome}
                  </h1>
                  {!funcionario.ativo && (
                    <Badge variant='secondary'>Inativo</Badge>
                  )}
                </div>
                <p className='text-muted-foreground text-sm'>
                  {[funcionario.cargo, funcionario.email]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {funcionario.comissao !== null && (
                  <p className='text-muted-foreground text-xs'>
                    Comissão de {funcionario.comissao}%
                  </p>
                )}
              </div>
            </div>

            <FuncionarioFormDialog
              funcionarioId={funcionario.id}
              servicos={servicos}
              gatilho={<Button variant='outline'>Editar</Button>}
              valoresIniciais={{
                nome: funcionario.nome,
                email: funcionario.email,
                telefone: funcionario.telefone ?? '',
                cargo: funcionario.cargo ?? '',
                bio: funcionario.bio ?? '',
                cor: funcionario.cor as never,
                comissao: funcionario.comissao ?? '',
                ativo: funcionario.ativo,
                servicoIds: funcionario.servicoIds
              }}
            />
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <MetricCard
            titulo='Atendimentos no mês'
            valor={String(metricas.atendimentosMes)}
            icone={CalendarCheck}
          />
          <MetricCard
            titulo='Faturamento no mês'
            valor={formatarMoeda(metricas.faturamentoMes)}
            icone={TrendingUp}
          />
          <MetricCard
            titulo='Ocupação (30 dias)'
            valor={
              metricas.ocupacao === null
                ? '—'
                : `${metricas.ocupacao.toFixed(0)}%`
            }
            detalhe={
              metricas.ocupacao === null
                ? 'Defina a jornada para calcular'
                : 'Tempo atendido sobre a jornada'
            }
            icone={Gauge}
          />
          <MetricCard
            titulo='Avaliação'
            valor={
              metricas.notaMedia === null
                ? '—'
                : metricas.notaMedia.toFixed(1).replace('.', ',')
            }
            detalhe={`${metricas.totalAvaliacoes} avaliação(ões)`}
            icone={Star}
          />
        </div>

        {(metricas.cancelamentos30d > 0 || metricas.faltas30d > 0) && (
          <div className='grid gap-4 sm:grid-cols-2'>
            <MetricCard
              titulo='Cancelamentos (30 dias)'
              valor={String(metricas.cancelamentos30d)}
              icone={XCircle}
              tom={metricas.cancelamentos30d > 0 ? 'atencao' : 'padrao'}
            />
            <MetricCard
              titulo='Não comparecimentos (30 dias)'
              valor={String(metricas.faltas30d)}
              icone={XCircle}
              tom={metricas.faltas30d > 0 ? 'atencao' : 'padrao'}
            />
          </div>
        )}

        <div className='grid gap-6 lg:grid-cols-2'>
          <JornadaForm
            funcionarioId={funcionario.id}
            jornadaInicial={jornada}
          />

          <div className='space-y-6'>
            <BloqueiosCard
              funcionarioId={funcionario.id}
              bloqueios={bloqueios}
            />

            <Card>
              <CardHeader>
                <CardTitle>Próximos atendimentos</CardTitle>
              </CardHeader>
              <CardContent className='p-0'>
                {proximosAtendimentos.length === 0 ? (
                  <p className='text-muted-foreground px-6 pb-6 text-sm'>
                    Nenhum atendimento agendado.
                  </p>
                ) : (
                  <ul className='divide-border divide-y'>
                    {proximosAtendimentos.map((atendimento) => (
                      <li
                        key={atendimento.id}
                        className='flex items-center justify-between gap-3 px-6 py-3 text-sm'
                      >
                        <div className='min-w-0'>
                          <Link
                            href={`/admin/dashboard/clientes/${atendimento.cliente.id}`}
                            className='truncate font-medium hover:underline'
                          >
                            {atendimento.cliente.nome}
                          </Link>
                          <p className='text-muted-foreground truncate text-xs'>
                            {atendimento.servico}
                          </p>
                        </div>

                        <div className='shrink-0 text-right'>
                          <p className='font-medium tabular-nums'>
                            {format(
                              parseISO(atendimento.data),
                              "dd/MM 'às' HH:mm"
                            )}
                          </p>
                          <p className='text-muted-foreground text-xs'>
                            {ROTULOS_STATUS[atendimento.status] ??
                              atendimento.status}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className='grid gap-6 lg:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Foto</CardTitle>
              <CardDescription>
                Aparece na página pública e na agenda.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FotoUpload
                tipo='funcionario'
                id={funcionario.id}
                rotulo='Foto do profissional'
                valorAtual={funcionario.foto}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Serviços executados</CardTitle>
              <CardDescription>
                Define o que este profissional aparece oferecendo no
                agendamento.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {funcionario.servicos.length === 0 ? (
                <p className='text-destructive text-sm'>
                  Nenhum serviço vinculado — este profissional não pode receber
                  agendamentos.
                </p>
              ) : (
                <div className='flex flex-wrap gap-2'>
                  {funcionario.servicos.map((servico) => (
                    <Badge key={servico.id} variant='secondary'>
                      {servico.nome}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Últimas avaliações</CardTitle>
            </CardHeader>
            <CardContent className='p-0'>
              {avaliacoes.length === 0 ? (
                <p className='text-muted-foreground px-6 pb-6 text-sm'>
                  Este profissional ainda não recebeu avaliações.
                </p>
              ) : (
                <ul className='divide-border divide-y'>
                  {avaliacoes.map((avaliacao) => (
                    <li key={avaliacao.id} className='px-6 py-3 text-sm'>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-medium'>{avaliacao.cliente}</span>
                        <span className='flex items-center gap-1'>
                          <Star
                            className='fill-primary text-primary size-3.5'
                            aria-hidden
                          />
                          {avaliacao.nota}
                        </span>
                      </div>
                      {avaliacao.comentario && (
                        <p className='text-muted-foreground mt-1'>
                          {avaliacao.comentario}
                        </p>
                      )}
                      <p className='text-muted-foreground mt-1 text-xs'>
                        {format(parseISO(avaliacao.criadoEm), "d 'de' MMMM", {
                          locale: ptBR
                        })}
                      </p>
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
