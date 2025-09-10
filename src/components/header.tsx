'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

import { Button } from './ui/button';
import { SignInDialog } from './signin-dialog';
import { HamburgerMenu } from './hamburger-menu';
import { Dialog, DialogTrigger } from './ui/dialog';

import { CalendarDays, UserCircle2Icon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { SignOutDialog } from './signout-dialog';

export const Header = () => {
  const [isUserAuth, setUserAuth] = useState(false);

  const { data, status } = useSession();
  const router = useRouter();

  const handleToBookings = () => {
    if (isUserAuth) {
      router.push('/agendamentos');
    } else {
      setUserAuth(true);
    }
  };

  console.log('header', data);

  return (
    <header className='bg-background border-secondary flex items-center justify-between border-b p-5 lg:px-32'>
      <Link href={'/'} prefetch={true} className='flex items-center gap-4'>
        <Image src='/logo_blue.png' alt='testeeeeee' width={40} height={18} />
        <span className='text-2xl'>testeeeeee</span>
      </Link>

      <div className='lg:hidden'>
        <HamburgerMenu />
      </div>

      <div className='hidden lg:flex lg:gap-2'>
        {status === 'unauthenticated' && (
          <Dialog open={isUserAuth} onOpenChange={setUserAuth}>
            <DialogTrigger asChild>
              <Button className='flex w-full items-center justify-start gap-2 rounded-lg'>
                <UserCircle2Icon size={16} />
                Perfil
              </Button>
            </DialogTrigger>

            <SignInDialog />
          </Dialog>
        )}

        <Button
          variant={'ghost'}
          onClick={handleToBookings}
          className='flex items-center justify-start gap-2'
        >
          <CalendarDays size={16} />
          Agendamentos
        </Button>

        {status === 'authenticated' && (
          <Dialog>
            <DialogTrigger asChild>
              <div className='hover:bg-secondary/70 flex w-full cursor-pointer items-center gap-2 rounded-md px-4'>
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
    </header>
  );
};
