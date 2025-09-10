import type { Metadata } from 'next';

import '../globals.css';

import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

export const metadata: Metadata = {
  icons: {
    shortcut: { url: '/favicon.ico' }
  },
  title: {
    template: 'testeeeeee',
    default: 'testeeeeee'
  },
  description: 'Catálogos de barbearias em sua mão'
};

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
