import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, MessageCircle, Phone } from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requirePermissao, sessaoTem } from '@/lib/auth-guards';
import { iniciais } from '@/lib/images';
import { obterCliente } from '@/features/clientes/queries';
import { ClienteFormDialog } from '@/features/clientes/components/cliente-form-dialog';
import { formatarMoeda, ROTULOS_STATUS } from '@/features/overview/types';
import { linkWhatsApp } from '@/lib/whatsapp/link';

export const metadata: Metadata = {
  title: 'Cliente'
};

const VARIANTE_STATUS: Record<
  string,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  CONCLUIDO: 'default',
  CONFIRMADO: 'default',
  PENDENTE: 'secondary',
  CANCELADO: 'destructive',
  NAO_COMPARECEU: 'destructive'
};

export default async function ClientePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePermissao('cliente.ver');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const { id } = await params;
  const resultado = await obterCliente(id);

  if (!resultado) {
    notFound();
  }

  const { cliente, agendamentos, estatisticas } = resultado;
  const podeGerenciar = sessaoTem(session, 'cliente.gerenciar');
  const whatsapp = cliente.whatsapp ?? cliente.telefone;

  const metricas = [
    {
      rotulo: 'Atendimentos',
      valor: String(estatisticas.totalAtendimentos)
    },
    { rotulo: 'Total gasto', valor: formatarMoeda(estatisticas.totalGasto) },
    { rotulo: 'Ticket médio', valor: formatarMoeda(estatisticas.ticketMedio) },
    { rotulo: 'Cancelamentos', valor: String(estatisticas.cancelamentos) },
    { rotulo: 'Faltas', valor: String(estatisticas.faltas) },
    {
      rotulo: 'Último atendimento',
      valor: estatisticas.ultimoAtendimento
        ? format(parseISO(estatisticas.ultimoAtendimento), 'dd/MM/yyyy')
        : '—'
    },
    {
      rotulo: 'Próximo horário',
      valor: estatisticas.proximoAtendimento
        ? format(parseISO(estatisticas.proximoAtendimento), "dd/MM 'às' HH:mm")
        : '—'
    }
  ];

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div>
          <Button variant='ghost' size='sm' asChild className='mb-2 -ml-2'>
            <Link href='/admin/dashboard/clientes'>
              <ArrowLeft className='mr-1.5 size-4' />
              Clientes
            </Link>
          </Button>

          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <Avatar className='size-14'>
                <AvatarImage src={cliente.foto ?? undefined} />
                <AvatarFallback className='text-lg'>
                  {iniciais(cliente.nome)}
                </AvatarFallback>
              </Avatar>

              <div className='space-y-1'>
                <div className='flex items-center gap-2'>
                  <h1 className='text-2xl font-bold tracking-tight'>
                    {cliente.nome}
                  </h1>
                  {!cliente.ativo && <Badge variant='secondary'>Inativo</Badge>}
                </div>
                <p className='text-muted-foreground text-sm'>
                  Cliente desde{' '}
                  {format(cliente.criadoEm, "MMMM 'de' yyyy", { locale: ptBR })}
                </p>
              </div>
            </div>

            <div className='flex flex-wrap gap-2'>
              {whatsapp && (
                <Button variant='outline' asChild>
                  <a
                    href={linkWhatsApp(whatsapp)}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    <MessageCircle className='mr-2 size-4' />
                    WhatsApp
                  </a>
                </Button>
              )}

              {podeGerenciar && (
                <ClienteFormDialog
                  clienteId={cliente.id}
                  gatilho={<Button variant='outline'>Editar</Button>}
                  valoresIniciais={{
                    nome: cliente.nome,
                    telefone: cliente.telefone ?? '',
                    whatsapp: cliente.whatsapp ?? '',
                    email: cliente.email ?? '',
                    observacoes: cliente.observacoes ?? ''
                  }}
                />
              )}
            </div>
          </div>
        </div>

        <div className='grid gap-6 lg:grid-cols-[320px_1fr]'>
          <div className='space-y-6'>
            <Card>
              <CardHeader>
                <CardTitle>Dados</CardTitle>
              </CardHeader>
              <CardContent className='space-y-3 text-sm'>
                <div>
                  <p className='text-muted-foreground text-xs'>Telefone</p>
                  <p className='flex items-center gap-1.5'>
                    {cliente.telefone ? (
                      <>
                        <Phone className='size-3.5' aria-hidden />
                        {cliente.telefone}
                      </>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>
                <div>
                  <p className='text-muted-foreground text-xs'>WhatsApp</p>
                  <p>{cliente.whatsapp ?? '—'}</p>
                </div>
                <div>
                  <p className='text-muted-foreground text-xs'>Email</p>
                  <p className='break-all'>{cliente.email ?? '—'}</p>
                </div>
                <div>
                  <p className='text-muted-foreground text-xs'>Observações</p>
                  <p className='whitespace-pre-line'>
                    {cliente.observacoes ?? '—'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Estatísticas</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className='divide-border divide-y text-sm'>
                  {metricas.map((metrica) => (
                    <div
                      key={metrica.rotulo}
                      className='flex items-center justify-between gap-3 py-2'
                    >
                      <dt className='text-muted-foreground'>
                        {metrica.rotulo}
                      </dt>
                      <dd className='font-medium tabular-nums'>
                        {metrica.valor}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Histórico de atendimentos</CardTitle>
            </CardHeader>
            <CardContent className='p-0'>
              {agendamentos.length === 0 ? (
                <p className='text-muted-foreground px-6 py-12 text-center text-sm'>
                  Este cliente ainda não tem atendimentos registrados.
                </p>
              ) : (
                <div className='overflow-x-auto'>
                  <table className='w-full min-w-2xl border-collapse text-sm'>
                    <thead>
                      <tr className='border-border text-muted-foreground border-b text-left'>
                        <th className='px-4 py-3 font-medium'>Data</th>
                        <th className='px-4 py-3 font-medium'>Serviço</th>
                        <th className='px-4 py-3 font-medium'>Profissional</th>
                        <th className='px-4 py-3 text-right font-medium'>
                          Valor
                        </th>
                        <th className='px-4 py-3 font-medium'>Status</th>
                        <th className='px-4 py-3 font-medium'>Pagamento</th>
                      </tr>
                    </thead>
                    <tbody className='divide-border divide-y'>
                      {agendamentos.map((agendamento) => (
                        <tr key={agendamento.id}>
                          <td className='px-4 py-3 whitespace-nowrap'>
                            {format(
                              parseISO(agendamento.data),
                              "dd/MM/yy 'às' HH:mm"
                            )}
                          </td>
                          <td className='px-4 py-3'>{agendamento.servico}</td>
                          <td className='text-muted-foreground px-4 py-3'>
                            {agendamento.funcionario}
                          </td>
                          <td className='px-4 py-3 text-right tabular-nums'>
                            {formatarMoeda(agendamento.valor)}
                          </td>
                          <td className='px-4 py-3'>
                            <Badge
                              variant={
                                VARIANTE_STATUS[agendamento.status] ??
                                'secondary'
                              }
                            >
                              {ROTULOS_STATUS[agendamento.status] ??
                                agendamento.status}
                            </Badge>
                          </td>
                          <td className='text-muted-foreground px-4 py-3'>
                            {agendamento.pagamento?.status === 'PAGO'
                              ? 'Pago'
                              : (agendamento.pagamento?.status ?? '—')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
