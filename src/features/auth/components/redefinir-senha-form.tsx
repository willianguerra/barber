'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { redefinirSenha } from '@/features/auth/acoes-senha';

const MINIMO = 8;

export function RedefinirSenhaForm({ token }: { token: string }) {
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setErro(null);

    if (senha.length < MINIMO) {
      setErro(`A senha deve ter no mínimo ${MINIMO} caracteres.`);
      return;
    }

    // Conferida no cliente porque o servidor não tem como saber a intenção —
    // ele recebe uma senha só.
    if (senha !== confirmacao) {
      setErro('As senhas não conferem.');
      return;
    }

    setEnviando(true);

    try {
      const resultado = await redefinirSenha({ token, senha });

      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }

      setPronto(true);
    } finally {
      setEnviando(false);
    }
  };

  if (pronto) {
    return (
      <Card className='w-full max-w-md'>
        <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
          <CheckCircle2 className='size-10 text-emerald-600' />
          <h1 className='text-xl font-bold'>Senha alterada</h1>
          <p className='text-muted-foreground text-sm'>
            Você já pode entrar com a nova senha.
          </p>
          <Button asChild className='mt-2'>
            <Link href='/'>Ir para o início</Link>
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
            <h1 className='text-xl font-bold'>Criar nova senha</h1>
            <p className='text-muted-foreground text-sm'>
              Escolha uma senha de pelo menos {MINIMO} caracteres.
            </p>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='senha'>Nova senha</Label>
            <Input
              id='senha'
              type='password'
              autoComplete='new-password'
              required
              minLength={MINIMO}
              value={senha}
              onChange={(evento) => setSenha(evento.target.value)}
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='confirmacao'>Repetir a senha</Label>
            <Input
              id='confirmacao'
              type='password'
              autoComplete='new-password'
              required
              minLength={MINIMO}
              value={confirmacao}
              onChange={(evento) => setConfirmacao(evento.target.value)}
            />
          </div>

          {erro ? <p className='text-destructive text-sm'>{erro}</p> : null}

          <Button type='submit' className='w-full' disabled={enviando}>
            {enviando ? <Loader2 className='mr-2 size-4 animate-spin' /> : null}
            Salvar nova senha
          </Button>

          <p className='text-muted-foreground text-center text-sm'>
            <Link
              href='/recuperar-senha'
              className='underline underline-offset-4'
            >
              Pedir um novo link
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
