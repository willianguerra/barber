import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import PageContainer from '@/components/layout/page-container';
import { requirePermissao } from '@/lib/auth-guards';
import { ConfiguracoesNav } from '@/features/configuracoes/components/configuracoes-nav';

export const metadata: Metadata = {
  title: 'Configurações'
};

export default async function ConfiguracoesLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await requirePermissao('configuracao.gerenciar');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-6'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>Configurações</h1>
          <p className='text-muted-foreground text-sm'>
            Ajuste os dados, a identidade visual e as regras de funcionamento da
            barbearia.
          </p>
        </div>

        <ConfiguracoesNav />

        <div className='pb-10'>{children}</div>
      </div>
    </PageContainer>
  );
}
