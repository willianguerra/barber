import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { UserRound } from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { requirePermissao, sessaoTem } from '@/lib/auth-guards';
import { iniciais } from '@/lib/images';
import { listarClientes } from '@/features/clientes/queries';
import { ClienteFormDialog } from '@/features/clientes/components/cliente-form-dialog';
import { ClientesFiltros } from '@/features/clientes/components/clientes-filtros';
import { formatarMoeda } from '@/features/overview/types';

export const metadata: Metadata = {
  title: 'Clientes'
};

type Props = {
  searchParams: Promise<{
    busca?: string;
    status?: string;
    pagina?: string;
  }>;
};

function dataCurta(iso: string | null) {
  return iso ? format(parseISO(iso), 'd MMM yy', { locale: ptBR }) : '—';
}

export default async function ClientesPage({ searchParams }: Props) {
  const session = await requirePermissao('cliente.ver');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const podeGerenciar = sessaoTem(session, 'cliente.gerenciar');
  const params = await searchParams;
  const paginaAtual = Number(params.pagina ?? '1') || 1;
  const status = (params.status ?? 'todos') as 'todos' | 'ativos' | 'inativos';

  const { clientes, total, porPagina } = await listarClientes({
    busca: params.busca,
    status,
    pagina: paginaAtual
  });

  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const temFiltro = Boolean(params.busca) || status !== 'todos';

  function linkPagina(pagina: number) {
    const parametros = new URLSearchParams();
    if (params.busca) parametros.set('busca', params.busca);
    if (status !== 'todos') parametros.set('status', status);
    if (pagina > 1) parametros.set('pagina', String(pagina));
    const query = parametros.toString();
    return query
      ? `/admin/dashboard/clientes?${query}`
      : '/admin/dashboard/clientes';
  }

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Clientes</h1>
            <p className='text-muted-foreground text-sm'>
              {total}{' '}
              {total === 1 ? 'cliente cadastrado' : 'clientes cadastrados'}
            </p>
          </div>

          {podeGerenciar && <ClienteFormDialog />}
        </div>

        <ClientesFiltros
          buscaInicial={params.busca ?? ''}
          statusInicial={status}
        />

        {clientes.length === 0 ? (
          <Card>
            <CardContent className='flex flex-col items-center gap-3 py-16 text-center'>
              <UserRound
                className='text-muted-foreground size-10'
                aria-hidden
              />
              <div className='space-y-1'>
                <p className='font-medium'>
                  {temFiltro
                    ? 'Nenhum cliente encontrado'
                    : 'Nenhum cliente cadastrado'}
                </p>
                <p className='text-muted-foreground max-w-sm text-sm'>
                  {temFiltro
                    ? 'Ajuste a busca ou o filtro de status para ver outros resultados.'
                    : 'Cadastre o primeiro cliente para registrar atendimentos e acompanhar o histórico.'}
                </p>
              </div>
              {!temFiltro && podeGerenciar && <ClienteFormDialog />}
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className='p-0'>
                <div className='overflow-x-auto'>
                  <table className='w-full min-w-3xl border-collapse text-sm'>
                    <thead>
                      <tr className='border-border text-muted-foreground border-b text-left'>
                        <th className='px-4 py-3 font-medium'>Cliente</th>
                        <th className='px-4 py-3 font-medium'>Contato</th>
                        <th className='px-4 py-3 text-center font-medium'>
                          Atendimentos
                        </th>
                        <th className='px-4 py-3 text-right font-medium'>
                          Total gasto
                        </th>
                        <th className='px-4 py-3 font-medium'>Último</th>
                        <th className='px-4 py-3 font-medium'>Próximo</th>
                        <th className='px-4 py-3 font-medium'>Status</th>
                      </tr>
                    </thead>
                    <tbody className='divide-border divide-y'>
                      {clientes.map((cliente) => (
                        <tr
                          key={cliente.id}
                          className='hover:bg-muted/40 transition-colors'
                        >
                          <td className='px-4 py-3'>
                            <Link
                              href={`/admin/dashboard/clientes/${cliente.id}`}
                              className='flex items-center gap-3'
                            >
                              <Avatar className='size-9'>
                                <AvatarImage src={cliente.foto ?? undefined} />
                                <AvatarFallback>
                                  {iniciais(cliente.nome)}
                                </AvatarFallback>
                              </Avatar>
                              <span className='font-medium hover:underline'>
                                {cliente.nome}
                              </span>
                            </Link>
                          </td>
                          <td className='text-muted-foreground px-4 py-3'>
                            <div>{cliente.telefone ?? '—'}</div>
                            <div className='text-xs'>{cliente.email ?? ''}</div>
                          </td>
                          <td className='px-4 py-3 text-center tabular-nums'>
                            {cliente.totalAtendimentos}
                          </td>
                          <td className='px-4 py-3 text-right tabular-nums'>
                            {formatarMoeda(cliente.totalGasto)}
                          </td>
                          <td className='text-muted-foreground px-4 py-3'>
                            {dataCurta(cliente.ultimoAtendimento)}
                          </td>
                          <td className='px-4 py-3'>
                            {cliente.proximoAtendimento ? (
                              <span className='text-primary font-medium'>
                                {dataCurta(cliente.proximoAtendimento)}
                              </span>
                            ) : (
                              <span className='text-muted-foreground'>—</span>
                            )}
                          </td>
                          <td className='px-4 py-3'>
                            <Badge
                              variant={cliente.ativo ? 'default' : 'secondary'}
                            >
                              {cliente.ativo ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {totalPaginas > 1 && (
              <div className='flex items-center justify-between'>
                <p className='text-muted-foreground text-sm'>
                  Página {paginaAtual} de {totalPaginas}
                </p>
                <div className='flex gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    asChild={paginaAtual > 1}
                    disabled={paginaAtual <= 1}
                  >
                    {paginaAtual > 1 ? (
                      <Link href={linkPagina(paginaAtual - 1)}>Anterior</Link>
                    ) : (
                      <span>Anterior</span>
                    )}
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    asChild={paginaAtual < totalPaginas}
                    disabled={paginaAtual >= totalPaginas}
                  >
                    {paginaAtual < totalPaginas ? (
                      <Link href={linkPagina(paginaAtual + 1)}>Próxima</Link>
                    ) : (
                      <span>Próxima</span>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </PageContainer>
  );
}
