import { Toaster } from '@/components/ui/sonner';
import type { Metadata } from 'next';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Lato } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';
import ThemeProvider from '@/components/layout/ThemeToggle/theme-provider';
import Providers from '@/components/layout/providers';
import { auth } from '@/lib/auth';
import {
  getConfiguracaoEmpresa,
  nomeExibicao,
  enderecoCompleto
} from '@/lib/configuracao';
import { cssDoTema, themeModeParaNextThemes } from '@/lib/theme';

/**
 * Título, descrição, favicon e Open Graph vêm de Configurações → Empresa.
 * Nada de metadata fixa com o nome do template.
 */
export async function generateMetadata(): Promise<Metadata> {
  const empresa = await getConfiguracaoEmpresa();
  const nome = nomeExibicao(empresa);
  const descricao =
    empresa.descricao?.trim() ||
    `Agende seu horário na ${nome} de forma rápida e online.`;

  return {
    title: {
      default: nome,
      template: `%s · ${nome}`
    },
    description: descricao,
    applicationName: nome,
    icons: {
      shortcut: { url: empresa.favicon || '/favicon.ico' },
      icon: empresa.favicon || '/favicon.ico'
    },
    openGraph: {
      title: nome,
      description: descricao,
      type: 'website',
      locale: 'pt_BR',
      siteName: nome,
      ...(empresa.banner ? { images: [{ url: empresa.banner }] } : {})
    },
    ...(enderecoCompleto(empresa)
      ? {
          other: {
            'business:contact_data:street_address': enderecoCompleto(empresa)!
          }
        }
      : {})
  };
}

const lato = Lato({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  display: 'swap'
});

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const [session, empresa] = await Promise.all([
    auth(),
    getConfiguracaoEmpresa()
  ]);
  const temaCss = cssDoTema(empresa);

  return (
    <html lang='pt-BR' className={`${lato.className}`} suppressHydrationWarning>
      <head>
        {temaCss ? (
          <style
            id='tema-empresa'
            // Conteúdo gerado a partir de valores numéricos validados em
            // `cssDoTema` — não há entrada de texto livre aqui.
            dangerouslySetInnerHTML={{ __html: temaCss }}
          />
        ) : null}
      </head>
      <body className='h-full text-base'>
        <Providers session={session}>
          <NextTopLoader showSpinner={false} />
          <NuqsAdapter>
            <ThemeProvider
              attribute='class'
              defaultTheme={themeModeParaNextThemes(empresa.themeMode)}
              enableSystem
            >
              <Toaster />
              {children}
            </ThemeProvider>
          </NuqsAdapter>
        </Providers>
      </body>
    </html>
  );
}
