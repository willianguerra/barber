'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

import { Button } from './ui/button';
import { SignInDialog } from './signin-dialog';
import { HamburgerMenu } from './hamburger-menu';
import { Dialog, DialogTrigger } from './ui/dialog';

import { CalendarDays, LayoutDashboard, UserCircle2Icon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { SignOutDialog } from './signout-dialog';
import { USER_ROLES } from '@/lib/roles';

export const Header = () => {
  const [isSignInOpen, setSignInOpen] = useState(false);

  const { data, status } = useSession();
  const router = useRouter();
  const isAuthenticated = status === 'authenticated';
  const isAdmin = data?.user?.role === USER_ROLES.ADMIN;

  const handleToBookings = () => {
    if (isAuthenticated) {
      router.push('/agendamentos');
      return;
    }

    setSignInOpen(true);
  };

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
          <Dialog open={isSignInOpen} onOpenChange={setSignInOpen}>
            <DialogTrigger asChild>
              <Button className='flex w-full items-center justify-start gap-2 rounded-lg'>
                <UserCircle2Icon size={16} />
                Perfil
              </Button>
            </DialogTrigger>

            <SignInDialog onAuthenticated={() => setSignInOpen(false)} />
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

        {isAdmin && (
          <Button
            variant='secondary'
            asChild
            className='flex items-center justify-start gap-2'
          >
            <Link href='/admin/dashboard' prefetch>
              <LayoutDashboard size={16} />
              Painel admin
            </Link>
          </Button>
        )}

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
