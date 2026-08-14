import { Metadata } from 'next';

import SignInViewPage from '@/features/auth/components/sigin-view';

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Acesso ao painel administrativo.',
  // Tela de login não deve aparecer em buscadores.
  robots: { index: false, follow: false }
};

export default function Page() {
  return <SignInViewPage />;
}
