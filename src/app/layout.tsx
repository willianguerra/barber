import { Toaster } from '@/components/ui/sonner';
import type { Metadata } from 'next';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Lato } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';
import ThemeProvider from '@/components/layout/ThemeToggle/theme-provider';
import Providers from '@/components/layout/providers';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Next Shadcn',
  description: 'Basic dashboard with Next.js and Shadcn',
  icons: {
    shortcut: { url: '/favicon.ico' }
  }
};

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
  const session = await auth();

  return (
    <html lang='en' className={`${lato.className}`} suppressHydrationWarning>
      <body className='h-full text-base'>
        <Providers session={session}>
          <NextTopLoader showSpinner={false} />
          <NuqsAdapter>
            <ThemeProvider attribute='class' defaultTheme='system' enableSystem>
              <Toaster />
              {children}
            </ThemeProvider>
          </NuqsAdapter>
        </Providers>
      </body>
    </html>
  );
}
