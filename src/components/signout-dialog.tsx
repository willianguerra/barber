import { signOut } from 'next-auth/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useRouter } from 'next/navigation';
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from './ui/dialog';

import { Button } from './ui/button';

interface SignOutDialogProps {
  onSignedOut?: () => void;
}

export const SignOutDialog = ({ onSignedOut }: SignOutDialogProps) => {
  const router = useRouter();

  const handleLogoutClick = async () => {
    await signOut({
      redirect: false
    });

    router.refresh();
    onSignedOut?.();
  };

  return (
    <DialogContent className='flex w-fit flex-col items-center justify-center rounded-lg border-none'>
      <DialogHeader>
        <DialogTitle className='text-center'>Sair</DialogTitle>
        <DialogDescription className='text-center text-gray-400'>
          Deseja mesmo sair da plataforma?
        </DialogDescription>
      </DialogHeader>

      <div className='flex w-full justify-between gap-4'>
        <DialogPrimitive.Close asChild>
          <Button
            variant={'secondary'}
            className='flex w-full min-w-32 items-center justify-center gap-2 font-bold'
          >
            Cancelar
          </Button>
        </DialogPrimitive.Close>

        <Button
          variant={'destructive'}
          onClick={handleLogoutClick}
          className='flex w-full min-w-32 items-center justify-center gap-2 font-bold'
        >
          Sair
        </Button>
      </div>
    </DialogContent>
  );
};
