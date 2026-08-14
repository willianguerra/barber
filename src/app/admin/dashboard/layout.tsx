import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { requirePainelSession } from '@/lib/auth-guards';
import { getConfiguracaoEmpresa, nomeExibicao } from '@/lib/configuracao';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  // Admin, recepção e profissional entram no painel; o que cada um enxerga é
  // decidido pela permissão, na sidebar e em cada rota.
  const session = await requirePainelSession();

  if (!session) {
    redirect('/');
  }

  const [empresa, cookieStore] = await Promise.all([
    getConfiguracaoEmpresa(),
    cookies()
  ]);

  const defaultOpen = cookieStore.get('sidebar:state')?.value === 'true';

  return (
    <KBar>
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebar
          identidade={{
            nome: nomeExibicao(empresa),
            logo: empresa.logo,
            logoCompacta: empresa.logoCompacta
          }}
        />
        <SidebarInset>
          <Header />
          {children}
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
