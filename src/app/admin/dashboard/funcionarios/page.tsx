import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UserPen } from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { requirePermissao } from '@/lib/auth-guards';
import { iniciais } from '@/lib/images';
import { tailwindColors } from '@/calendar/types';
import {
  listarFuncionarios,
  listarServicosAtivos
} from '@/features/funcionarios/queries';
import { FuncionarioFormDialog } from '@/features/funcionarios/components/funcionario-form-dialog';
import { ReordenarFuncionarios } from '@/features/funcionarios/components/reordenar-funcionarios';

export const metadata: Metadata = {
  title: 'Profissionais'
};

export default async function FuncionariosPage() {
  const session = await requirePermissao('profissional.gerenciar');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const [funcionarios, servicos] = await Promise.all([
    listarFuncionarios(),
    listarServicosAtivos()
  ]);

  const ativos = funcionarios.filter((f) => f.ativo).length;

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Profissionais</h1>
            <p className='text-muted-foreground text-sm'>
              {ativos} ativo(s) de {funcionarios.length} cadastrado(s)
            </p>
          </div>

          <div className='flex flex-wrap gap-2'>
            <ReordenarFuncionarios funcionarios={funcionarios} />
            <FuncionarioFormDialog servicos={servicos} />
          </div>
        </div>

        {funcionarios.length === 0 ? (
          <Card>
            <CardContent className='flex flex-col items-center gap-3 py-16 text-center'>
              <UserPen className='text-muted-foreground size-10' aria-hidden />
              <div className='space-y-1'>
                <p className='font-medium'>Nenhum profissional cadastrado</p>
                <p className='text-muted-foreground max-w-sm text-sm'>
                  Cadastre seu primeiro profissional para começar a
                  disponibilizar horários.
                </p>
              </div>
              <FuncionarioFormDialog servicos={servicos} />
            </CardContent>
          </Card>
        ) : (
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            {funcionarios.map((funcionario) => (
              <Card
                key={funcionario.id}
                className={funcionario.ativo ? '' : 'opacity-60'}
              >
                <CardContent className='space-y-4 p-5'>
                  <div className='flex items-start gap-3'>
                    <Avatar className='size-12'>
                      <AvatarImage src={funcionario.foto ?? undefined} />
                      <AvatarFallback>
                        {iniciais(funcionario.nome)}
                      </AvatarFallback>
                    </Avatar>

                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-2'>
                        <span
                          aria-hidden
                          className='size-2.5 shrink-0 rounded-full'
                          style={{
                            backgroundColor:
                              tailwindColors[funcionario.cor] ?? '#6B7280'
                          }}
                        />
                        <Link
                          href={`/admin/dashboard/funcionarios/${funcionario.id}`}
                          className='truncate font-semibold hover:underline'
                        >
                          {funcionario.nome}
                        </Link>
                      </div>
                      <p className='text-muted-foreground truncate text-xs'>
                        {funcionario.cargo ?? funcionario.email}
                      </p>
                    </div>

                    {!funcionario.ativo && (
                      <Badge variant='secondary'>Inativo</Badge>
                    )}
                  </div>

                  <dl className='grid grid-cols-2 gap-2 text-sm'>
                    <div>
                      <dt className='text-muted-foreground text-xs'>
                        Serviços
                      </dt>
                      <dd className='font-medium'>
                        {funcionario.servicos.length}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-muted-foreground text-xs'>
                        Próximos
                      </dt>
                      <dd className='font-medium'>
                        {funcionario.proximosAtendimentos}
                      </dd>
                    </div>
                  </dl>

                  {funcionario.servicos.length === 0 && (
                    <p className='text-destructive text-xs'>
                      Sem serviços vinculados — não pode receber agendamentos.
                    </p>
                  )}

                  {funcionario.intervalosJornada === 0 && (
                    <p className='text-muted-foreground text-xs'>
                      Sem jornada própria: herda o horário da barbearia.
                    </p>
                  )}

                  <div className='flex gap-2'>
                    <FuncionarioFormDialog
                      funcionarioId={funcionario.id}
                      servicos={servicos}
                      gatilho={
                        <button
                          type='button'
                          className='border-input hover:bg-muted flex-1 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors'
                        >
                          Editar
                        </button>
                      }
                      valoresIniciais={{
                        nome: funcionario.nome,
                        email: funcionario.email,
                        telefone: funcionario.telefone ?? '',
                        cargo: funcionario.cargo ?? '',
                        bio: funcionario.bio ?? '',
                        cor: funcionario.cor as never,
                        comissao: funcionario.comissao ?? '',
                        ativo: funcionario.ativo,
                        servicoIds: funcionario.servicos.map((s) => s.id)
                      }}
                    />

                    <Link
                      href={`/admin/dashboard/funcionarios/${funcionario.id}`}
                      className='bg-primary text-primary-foreground hover:bg-primary/90 flex-1 rounded-md px-3 py-1.5 text-center text-sm font-medium transition-colors'
                    >
                      Ver perfil
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
