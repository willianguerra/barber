import Image from 'next/image';
import { Scissors } from 'lucide-react';

import {
  enderecoCompleto,
  getConfiguracaoEmpresa,
  nomeExibicao
} from '@/lib/configuracao';
import UserAuthForm from './user-auth-form';

/**
 * Tela de acesso ao painel. Logo, nome e mensagem vêm de Configurações →
 * Empresa; nada de marca fixa no código.
 */
export default async function SignInViewPage() {
  const empresa = await getConfiguracaoEmpresa();
  const nome = nomeExibicao(empresa);
  const endereco = enderecoCompleto(empresa);

  return (
    <div className='relative h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <div className='bg-sidebar text-sidebar-foreground relative hidden h-full flex-col justify-between p-10 lg:flex dark:border-r'>
        {empresa.imagemPublica && (
          <Image
            src={empresa.imagemPublica}
            alt=''
            fill
            aria-hidden
            className='object-cover opacity-20'
          />
        )}

        <div className='relative z-20 flex items-center gap-3 text-lg font-medium'>
          {empresa.logo ? (
            <Image
              src={empresa.logo}
              alt={nome}
              width={48}
              height={48}
              className='h-12 w-auto object-contain'
            />
          ) : (
            <span className='bg-sidebar-primary text-sidebar-primary-foreground flex size-10 items-center justify-center rounded-lg'>
              <Scissors className='size-5' aria-hidden />
            </span>
          )}
          {nome}
        </div>

        {(empresa.descricao || endereco) && (
          <div className='relative z-20 max-w-md space-y-2'>
            {empresa.descricao && (
              <p className='text-lg leading-relaxed'>{empresa.descricao}</p>
            )}
            {endereco && (
              <p className='text-sidebar-foreground/70 text-sm'>{endereco}</p>
            )}
          </div>
        )}
      </div>

      <div className='flex h-full items-center p-4 lg:p-8'>
        <div className='mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]'>
          <div className='flex flex-col space-y-2 text-center lg:hidden'>
            {empresa.logo ? (
              <Image
                src={empresa.logo}
                alt={nome}
                width={64}
                height={64}
                className='mx-auto h-12 w-auto object-contain'
              />
            ) : null}
            <h1 className='text-xl font-bold tracking-tight'>{nome}</h1>
          </div>

          <div className='flex flex-col space-y-2 text-center'>
            <h2 className='text-lg font-semibold tracking-tight'>
              Acesso ao painel
            </h2>
            <p className='text-muted-foreground text-sm'>
              Informe suas credenciais para continuar.
            </p>
          </div>

          <UserAuthForm />
        </div>
      </div>
    </div>
  );
}
