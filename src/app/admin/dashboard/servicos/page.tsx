import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Scissors } from 'lucide-react';

import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { requirePermissao } from '@/lib/auth-guards';
import {
  listarCategorias,
  listarCategoriasParaGestao,
  listarProfissionaisAtivos,
  listarServicos
} from '@/features/servicos/queries';
import { ServicosTabela } from '@/features/servicos/components/servicos-tabela';
import { ServicoFormDialog } from '@/features/servicos/components/servico-form-dialog';
import { CategoriaFormDialog } from '@/features/servicos/components/categoria-form-dialog';
import { CategoriasDialog } from '@/features/servicos/components/categorias-dialog';
import { ReordenarServicos } from '@/features/servicos/components/reordenar-servicos';

export const metadata: Metadata = {
  title: 'Serviços'
};

export default async function ServicosPage() {
  const session = await requirePermissao('servico.gerenciar');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  const [servicos, categorias, categoriasGestao, profissionais] =
    await Promise.all([
      listarServicos(),
      listarCategorias(),
      listarCategoriasParaGestao(),
      listarProfissionaisAtivos()
    ]);

  const ativos = servicos.filter((servico) => servico.ativo).length;

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Serviços</h1>
            <p className='text-muted-foreground text-sm'>
              {ativos} ativo(s) de {servicos.length} cadastrado(s)
            </p>
          </div>

          <div className='flex flex-wrap gap-2'>
            <ReordenarServicos servicos={servicos} />
            <CategoriasDialog categorias={categoriasGestao} />
            <CategoriaFormDialog />
            <ServicoFormDialog
              categorias={categorias}
              profissionais={profissionais}
            />
          </div>
        </div>

        {profissionais.length === 0 && (
          <div className='border-border bg-muted/30 rounded-lg border border-dashed p-4 text-sm'>
            <p className='font-medium'>Nenhum profissional ativo</p>
            <p className='text-muted-foreground'>
              Um serviço só pode ser agendado se houver ao menos um profissional
              habilitado a executá-lo. Cadastre a equipe primeiro.
            </p>
          </div>
        )}

        {servicos.length === 0 ? (
          <Card>
            <CardContent className='flex flex-col items-center gap-3 py-16 text-center'>
              <Scissors className='text-muted-foreground size-10' aria-hidden />
              <div className='space-y-1'>
                <p className='font-medium'>Nenhum serviço cadastrado</p>
                <p className='text-muted-foreground max-w-sm text-sm'>
                  Cadastre o primeiro serviço com duração e preço para começar a
                  disponibilizar horários.
                </p>
              </div>
              <ServicoFormDialog
                categorias={categorias}
                profissionais={profissionais}
              />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className='p-0'>
              <ServicosTabela
                servicos={servicos}
                categorias={categorias}
                profissionais={profissionais}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
