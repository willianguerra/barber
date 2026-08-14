'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { FaGoogle } from 'react-icons/fa6';
import { toast } from 'sonner';
import { z } from 'zod';

import { RegisterDialog } from './register-dialog';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface SignInDialogProps {
  onAuthenticated?: () => void;
}

export function SignInDialog({ onAuthenticated }: SignInDialogProps) {
  const [registerUser, setRegisterUser] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { update } = useSession();

  const loginSchema = z.object({
    email: z.string().email('Email invalido').min(1, 'O email e obrigatorio'),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres')
  });
  type LoginFormInputs = z.infer<typeof loginSchema>;

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema)
  });

  const handleLoginGoogle = async () => {
    setIsLoading(true);

    await signIn('google', {
      callbackUrl: window.location.href
    });
  };

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    setIsLoading(true);

    try {
      const result = await signIn('credentials', {
        redirect: false,
        email: data.email,
        password: data.password
      });

      if (result?.error) {
        toast('Credenciais invalidas');
        return;
      }

      await update();
      router.refresh();
      onAuthenticated?.();
      toast('Usuario logado com sucesso!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DialogContent className='flex flex-col items-center justify-center rounded-lg border-none'>
      <DialogHeader>
        <DialogTitle className='text-center'>
          Faca login na plataforma
        </DialogTitle>
      </DialogHeader>

      <div className='flex w-full flex-col gap-4'>
        <div>
          <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
            <div>
              <Label htmlFor='email'>Email</Label>
              <Input
                id='email'
                type='email'
                {...register('email')}
                className={`w-full ${errors.email ? 'border-red-500' : ''}`}
              />
              {errors.email && (
                <p className='text-sm text-red-500'>{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor='password'>Senha</Label>
              <Input
                id='password'
                type='password'
                {...register('password')}
                className={`mb-0 w-full ${errors.password ? 'border-red-500' : ''}`}
              />
              {errors.password && (
                <p className='text-sm text-red-500'>
                  {errors.password.message}
                </p>
              )}

              <div className='mt-1 mb-3 space-y-1'>
                <div className='mt-0 flex items-center gap-2'>
                  <span className='text-sm text-gray-400'>Nao tem conta?</span>

                  <Dialog open={registerUser} onOpenChange={setRegisterUser}>
                    <DialogTrigger asChild>
                      <span className='cursor-pointer p-0 text-sm text-gray-200'>
                        Cadastre-se.
                      </span>
                    </DialogTrigger>

                    <RegisterDialog setOpenRegisterDialog={setRegisterUser} />
                  </Dialog>
                </div>

                <Link
                  href='/recuperar-senha'
                  className='text-sm text-gray-400 underline underline-offset-4'
                >
                  Esqueci minha senha
                </Link>
              </div>
              <Button type='submit' className='w-full' disabled={isLoading}>
                {isLoading ? 'Entrando...' : 'Login'}
              </Button>
            </div>
          </form>
        </div>
        <DialogFooter>
          <div className='flex w-full flex-col gap-2'>
            <DialogDescription className='text-center text-gray-400'>
              Conecte-se usando conta do Google.
            </DialogDescription>
            <Button
              variant={'outline'}
              onClick={handleLoginGoogle}
              disabled={isLoading}
              className='flex w-full items-center justify-center gap-2 font-bold'
            >
              <FaGoogle className='text-base text-white' />
              Google
            </Button>
          </div>
        </DialogFooter>
      </div>
    </DialogContent>
  );
}
