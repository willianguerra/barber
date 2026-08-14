import '../globals.css';

import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

/**
 * Sem `metadata` aqui de propósito: título, descrição e favicon são gerados no
 * layout raiz a partir de Configurações → Empresa. Redeclarar neste layout
 * sobrescreveria a configuração da barbearia por um valor fixo.
 */
export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className='h-full min-h-screen'>
      <Header />
      <div className='min-h-[calc(100vh-161px)]'>{children}</div>
      <Footer />
    </main>
  );
}
