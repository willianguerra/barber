'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSession } from 'next-auth/react';

import { Button } from './ui/button';
import { fotoOuFallback } from '@/lib/images';
import { Dialog } from './ui/dialog';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from './ui/sheet';
import { SignInDialog } from './signin-dialog';
import { SignOutDialog } from './signout-dialog';
import { isPapelAdministrativo } from '@/lib/roles';

import {
  CalendarDays,
  CalendarPlus,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MenuIcon
} from 'lucide-react';

export const HamburgerMenu = () => {
  const [isSheetOpen, setSheetOpen] = useState(false);
  const [isSignInOpen, setSignInOpen] = useState(false);
  const [isSignOutOpen, setSignOutOpen] = useState(false);
  const { data, status } = useSession();
  const router = useRouter();

  const user = data?.user;
  const isAuthenticated = status === 'authenticated';
  const isLoading = status === 'loading';
  // Recepção e profissional também têm painel — só o que veem lá dentro muda.
  const temPainel = isPapelAdministrativo(user?.role);

  const openSignIn = () => {
    setSheetOpen(false);
    setSignInOpen(true);
  };

  const openSignOut = () => {
    setSheetOpen(false);
    setSignOutOpen(true);
  };

  const goToBookings = () => {
    setSheetOpen(false);

    if (!isAuthenticated) {
      setSignInOpen(true);
      return;
    }

    router.push('/agendamentos');
  };

  return (
    <>
      <Sheet open={isSheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <Button
            variant='secondary'
            size='icon'
            aria-label='Abrir menu'
            className='hover:bg-primary size-8'
          >
            <MenuIcon size={16} />
          </Button>
        </SheetTrigger>

        <SheetContent className='flex flex-col p-0'>
          <SheetHeader className='border-secondary border-b p-5 text-left'>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>

          <div className='border-secondary flex items-center gap-3 border-b px-5 py-6'>
            <Image
              src={fotoOuFallback(user?.image)}
              alt={user?.name ?? 'Usuario'}
              width={44}
              height={44}
              className='rounded-full'
            />
            <div className='min-w-0'>
              <p className='truncate text-base font-bold'>
                {user?.name ?? 'Ola, faca seu login'}
              </p>
              <p className='text-muted-foreground truncate text-sm'>
                {user?.email ?? 'Acesse sua conta para reservar'}
              </p>
            </div>
          </div>

          <nav className='flex flex-1 flex-col gap-3 px-5 py-6'>
            <SheetClose asChild>
              <Link href='/' prefetch className='w-full'>
                <Button
                  variant='outline'
                  className='flex w-full items-center justify-start gap-2 rounded-lg'
                >
                  <Home size={16} />
                  Inicio
                </Button>
              </Link>
            </SheetClose>

            <SheetClose asChild>
              <Link href='/agendar' prefetch className='w-full'>
                <Button
                  variant='outline'
                  className='flex w-full items-center justify-start gap-2 rounded-lg'
                >
                  <CalendarPlus size={16} />
                  Agendar horário
                </Button>
              </Link>
            </SheetClose>

            <Button
              variant='outline'
              onClick={goToBookings}
              disabled={isLoading}
              className='flex w-full items-center justify-start gap-2 rounded-lg'
            >
              <CalendarDays size={16} />
              Agendamentos
            </Button>

            {temPainel && (
              <SheetClose asChild>
                <Link href='/admin/dashboard' prefetch className='w-full'>
                  <Button
                    variant='outline'
                    className='flex w-full items-center justify-start gap-2 rounded-lg'
                  >
                    <LayoutDashboard size={16} />
                    Painel admin
                  </Button>
                </Link>
              </SheetClose>
            )}

            {!isAuthenticated && (
              <Button
                variant='default'
                onClick={openSignIn}
                disabled={isLoading}
                className='mt-3 flex w-full items-center justify-start gap-2 rounded-lg'
              >
                <LogIn size={16} />
                Fazer login
              </Button>
            )}
          </nav>

          {isAuthenticated && (
            <div className='border-secondary border-t p-5'>
              <Button
                variant='secondary'
                onClick={openSignOut}
                className='flex w-full items-center justify-start gap-2 rounded-lg'
              >
                <LogOut size={16} />
                Sair
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={isSignInOpen} onOpenChange={setSignInOpen}>
        <SignInDialog onAuthenticated={() => setSignInOpen(false)} />
      </Dialog>

      <Dialog open={isSignOutOpen} onOpenChange={setSignOutOpen}>
        <SignOutDialog onSignedOut={() => setSignOutOpen(false)} />
      </Dialog>
    </>
  );
};
