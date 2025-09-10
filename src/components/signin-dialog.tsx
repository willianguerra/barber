import { useForm, type SubmitHandler } from 'react-hook-form';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/dialog';

import { Button } from './ui/button';
import { FaGoogle } from 'react-icons/fa6';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { RegisterDialog } from './register-dialog';
import { useState } from 'react';

export function SignInDialog() {
  const [registerUser, setRegisterUser] = useState(false);

  const loginSchema = z.object({
    email: z.string().email('Email inválido').min(1, 'O email é obrigatório'),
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
    await signIn('google');
  };

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    const result = await signIn('credentials', {
      redirect: false,
      email: data.email,
      password: data.password
    });
    if (result?.error) {
      toast('Credenciais inválidas');
    } else {
      toast('Usuário logado com sucesso!');
    }
  };

  return (
    <DialogContent className='flex flex-col items-center justify-center rounded-lg border-none'>
      <DialogHeader>
        <DialogTitle className='text-center'>
          Faça login na plataforma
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

              <div className='mt-1 mb-3'>
                <div className='mt-0 flex items-center gap-2'>
                  <span className='text-sm text-gray-400'>Não tem conta?</span>

                  <Dialog open={registerUser} onOpenChange={setRegisterUser}>
                    <DialogTrigger asChild>
                      <span className='cursor-pointer p-0 text-sm text-gray-200'>
                        Cadastre-se.
                      </span>
                    </DialogTrigger>

                    <RegisterDialog setOpenRegisterDialog={setRegisterUser} />
                  </Dialog>
                </div>
              </div>
              <Button type='submit' className='w-full'>
                Login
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
