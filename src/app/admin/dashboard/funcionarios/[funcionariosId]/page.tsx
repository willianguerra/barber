import FormCardSkeleton from '@/components/form-card-skeleton';
import PageContainer from '@/components/layout/page-container';
import { Suspense } from 'react';
import FuncionarioViewPage from '@/features/funcionarios/components/funcionarios-view-page';

export const metadata = {
  title: 'Dashboard : Funcionários View'
};

type PageProps = { params: Promise<{ funcionariosId: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  return (
    <PageContainer scrollable>
      <div className='flex-1 space-y-4'>
        <Suspense fallback={<FormCardSkeleton />}>
          <FuncionarioViewPage funcionariosId={params.funcionariosId} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
