'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { solicitarRecuperacaoSenha } from '@/features/auth/acoes-senha';

export function RecuperarSenhaForm() {
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);

    try {
      const resultado = await solicitarRecuperacaoSenha({ email });

      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }

      setMensagem(resultado.mensagem);
    } finally {
      setEnviando(false);
    }
  };

  if (mensagem) {
    return (
      <Card className='w-full max-w-md'>
        <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
          <CheckCircle2 className='size-10 text-emerald-600' />
          <p className='text-muted-foreground text-sm'>{mensagem}</p>
          <Button asChild variant='outline' className='mt-2'>
            <Link href='/'>Voltar ao início</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='w-full max-w-md'>
      <CardContent className='p-6'>
        <form onSubmit={enviar} className='space-y-4'>
          <div className='space-y-1'>
            <h1 className='text-xl font-bold'>Esqueceu a senha?</h1>
            <p className='text-muted-foreground text-sm'>
              Informe o email da sua conta e enviaremos um link para criar uma
              nova senha.
            </p>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='email'>Email</Label>
            <Input
              id='email'
              type='email'
              autoComplete='email'
              required
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder='voce@exemplo.com'
            />
          </div>

          {erro ? <p className='text-destructive text-sm'>{erro}</p> : null}

          <Button type='submit' className='w-full' disabled={enviando}>
            {enviando ? <Loader2 className='mr-2 size-4 animate-spin' /> : null}
            Enviar link
          </Button>

          <p className='text-muted-foreground text-center text-sm'>
            <Link href='/' className='underline underline-offset-4'>
              Voltar ao início
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
