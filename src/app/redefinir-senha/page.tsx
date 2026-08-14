import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

import { getConfiguracaoEmpresa, nomeExibicao } from '@/lib/configuracao';
import { RedefinirSenhaForm } from '@/features/auth/components/redefinir-senha-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Nova senha',
  robots: { index: false, follow: false }
};

/**
 * O token não é conferido aqui de propósito.
 *
 * Validar na renderização criaria um oráculo: dava para descobrir se um token
 * é válido só carregando a página, sem enviar nada. A verificação acontece uma
 * única vez, no envio, junto com a troca da senha.
 */
export default async function RedefinirSenhaPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ token }, empresa] = await Promise.all([
    searchParams,
    getConfiguracaoEmpresa()
  ]);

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

      {token ? (
        <RedefinirSenhaForm token={token} />
      ) : (
        <Card className='w-full max-w-md'>
          <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
            <AlertCircle className='text-muted-foreground size-10' />
            <p className='text-muted-foreground text-sm'>
              Link incompleto. Abra o endereço exatamente como recebeu no email.
            </p>
            <Button asChild variant='outline' className='mt-2'>
              <Link href='/recuperar-senha'>Pedir um novo link</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
