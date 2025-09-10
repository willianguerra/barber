'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';

import { Search } from '@/app/(barber)/_components/search';
import { BackToPage } from '@/components/go-back';
import { SignInDialog } from '@/components/signin-dialog';
import { HamburgerMenu } from '@/components/hamburger-menu';

import { Button } from '@/components/ui/button';
import { CalendarDays, UserCircle2Icon } from 'lucide-react';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { SignOutDialog } from '@/components/signout-dialog';
import { useRouter } from 'next/navigation';

export const FuncionarioHeader = () => {
  const [isUserAuth, setUserAuth] = React.useState(false);

  const { data, status } = useSession();
  const router = useRouter();

  const handleToAgendamentos = () => {
    if (isUserAuth) {
      return router.push('/agendamento');
    } else {
      setUserAuth(true);
    }
  };

  return (
    <div className='sm:bg-background sm:border-secondary absolute top-0 z-50 w-full p-5 sm:static sm:border-b lg:px-32'>
      <div className='flex justify-between sm:hidden'>
        <BackToPage />

        <HamburgerMenu />
      </div>

      <div className='hidden sm:flex sm:items-center sm:justify-between'>
        <Link href={'/'} prefetch={true} className='flex items-center gap-4'>
          <Image
            src='/logo_blue.png'
            alt='stack barber'
            width={40}
            height={18}
          />
          <span className='text-2xl'>stack barber</span>
        </Link>

        <div className='hidden sm:block lg:hidden'>
          <HamburgerMenu />
        </div>

        <div className='2lg:block 2lg:w-1/2 hidden'>
          <Search />
        </div>

        <div className='hidden lg:flex lg:gap-2'>
          <Button
            variant={'ghost'}
            onClick={handleToAgendamentos}
            className='flex items-center justify-start gap-2'
          >
            <CalendarDays size={16} />
            Agendamentos
          </Button>

          {status === 'unauthenticated' && (
            <Dialog open={isUserAuth} onOpenChange={setUserAuth}>
              <DialogTrigger asChild>
                <Button className='flex items-center justify-start gap-2 rounded-lg'>
                  <UserCircle2Icon size={16} />
                  Perfil
                </Button>
              </DialogTrigger>

              <SignInDialog />
            </Dialog>
          )}

          {status === 'authenticated' && (
            <Dialog>
              <DialogTrigger asChild>
                <div className='hover:bg-secondary/70 flex cursor-pointer items-center gap-2 rounded-md px-4'>
                  <Image
                    src={
                      data?.user?.image ??
                      'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
                    }
                    alt={data?.user?.name ?? 'Erro ao carregar imagem!'}
                    width={28}
                    height={28}
                    className='rounded-full'
                  />
                  <h2 className='font-bold tracking-tighter'>
                    {data?.user?.name}
                  </h2>
                </div>
              </DialogTrigger>

              <SignOutDialog />
            </Dialog>
          )}
        </div>
      </div>
    </div>
  );
};
