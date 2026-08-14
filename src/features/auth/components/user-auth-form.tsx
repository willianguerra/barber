'use client';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { getSession, signIn } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

const formSchema = z.object({
  email: z.string().email({ message: 'Informe o Email!' }),
  password: z.string().min(1, { message: 'Informe a senha!' })
});

type UserFormValue = z.infer<typeof formSchema>;

export default function UserAuthForm() {
  const [loading, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<UserFormValue>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' }
  });

  const onSubmit: SubmitHandler<UserFormValue> = async (data) => {
    startTransition(() => {
      signIn('credentials', {
        redirect: false,
        email: data.email,
        password: data.password
      }).then((result) => {
        if (result?.error) {
          toast('Credenciais invalidas');
          return;
        }

        getSession().then((session) => {
          if (session?.user?.role === 'admin') {
            toast('Usuario logado com sucesso!');
            router.push('/admin/dashboard/overview');
            return;
          }

          toast('Usuario nao tem permissao para acessar esse painel!');
          router.push('/');
        });
      });
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='w-full space-y-2'>
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type='email'
                  placeholder='Informe seu Email'
                  disabled={loading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Senha</FormLabel>
              <FormControl>
                <Input
                  type='password'
                  placeholder='Informe sua senha...'
                  disabled={loading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button disabled={loading} className='ml-auto w-full' type='submit'>
          Login
        </Button>

        <p className='text-muted-foreground pt-1 text-center text-sm'>
          <Link
            href='/recuperar-senha'
            className='underline underline-offset-4'
          >
            Esqueci minha senha
          </Link>
        </p>
      </form>
    </Form>
  );
}
