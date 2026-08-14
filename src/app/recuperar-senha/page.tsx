import type { Metadata } from 'next';
import Image from 'next/image';

import { getConfiguracaoEmpresa, nomeExibicao } from '@/lib/configuracao';
import { RecuperarSenhaForm } from '@/features/auth/components/recuperar-senha-form';

export const metadata: Metadata = {
  title: 'Recuperar senha',
  robots: { index: false, follow: false }
};

export default async function RecuperarSenhaPage() {
  const empresa = await getConfiguracaoEmpresa();

  return (
    <main className='bg-background flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-10'>
      {empresa.logo ? (
        <Image
          src={empresa.logo}
          alt={nomeExibicao(empresa)}
          width={160}
          height={64}
          className='h-16 w-auto object-contain'
        />
      ) : (
        <p className='text-2xl font-bold'>{nomeExibicao(empresa)}</p>
      )}

      <RecuperarSenhaForm />
    </main>
  );
}
