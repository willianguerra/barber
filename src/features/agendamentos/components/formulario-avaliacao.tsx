'use client';

import { useState } from 'react';
import { Loader2, Star } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { enviarAvaliacaoPorToken } from '@/features/agendamentos/acoes-avaliacao';

const NOTAS = [1, 2, 3, 4, 5];

const ROTULO_NOTA: Record<number, string> = {
  1: 'Muito ruim',
  2: 'Ruim',
  3: 'Regular',
  4: 'Bom',
  5: 'Excelente'
};

export function FormularioAvaliacao({
  agendamentoId,
  token,
  servico,
  profissional
}: {
  agendamentoId: string;
  token: string;
  servico: string;
  profissional: string;
}) {
  const [nota, setNota] = useState(0);
  const [notaHover, setNotaHover] = useState(0);
  const [comentario, setComentario] = useState('');
  const [publica, setPublica] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);

  const destacada = notaHover || nota;

  const enviar = async () => {
    if (nota === 0) {
      toast.error('Escolha uma nota de 1 a 5.', { position: 'top-center' });
      return;
    }

    setEnviando(true);

    try {
      const resultado = await enviarAvaliacaoPorToken({
        agendamentoId,
        token,
        nota,
        comentario,
        publica
      });

      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setEnviada(true);
    } finally {
      setEnviando(false);
    }
  };

  if (enviada) {
    return (
      <Card className='w-full max-w-md'>
        <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
          <Star className='size-10 fill-yellow-400 text-yellow-400' />
          <h2 className='text-xl font-bold'>Obrigado pela avaliação!</h2>
          <p className='text-muted-foreground text-sm'>
            Seu retorno ajuda a barbearia a melhorar o atendimento.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='w-full max-w-md'>
      <CardContent className='space-y-6 p-6'>
        <div className='space-y-1 text-center'>
          <h2 className='text-xl font-bold'>Como foi seu atendimento?</h2>
          <p className='text-muted-foreground text-sm'>
            {servico} com {profissional}
          </p>
        </div>

        <div className='flex flex-col items-center gap-2'>
          <div
            className='flex gap-1'
            onMouseLeave={() => setNotaHover(0)}
            role='radiogroup'
            aria-label='Nota do atendimento'
          >
            {NOTAS.map((valor) => (
              <button
                key={valor}
                type='button'
                role='radio'
                aria-checked={nota === valor}
                aria-label={`${valor} ${valor === 1 ? 'estrela' : 'estrelas'}`}
                onClick={() => setNota(valor)}
                onMouseEnter={() => setNotaHover(valor)}
                onFocus={() => setNotaHover(valor)}
                onBlur={() => setNotaHover(0)}
                className='focus-visible:ring-ring rounded-md p-1 focus-visible:ring-2 focus-visible:outline-none'
              >
                <Star
                  className={cn(
                    'size-9 transition-colors',
                    valor <= destacada
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-muted-foreground'
                  )}
                />
              </button>
            ))}
          </div>

          <p className='text-muted-foreground h-5 text-sm'>
            {destacada ? ROTULO_NOTA[destacada] : ''}
          </p>
        </div>

        <div className='space-y-2'>
          <Label htmlFor='comentario'>Comentário (opcional)</Label>
          <Textarea
            id='comentario'
            value={comentario}
            onChange={(evento) => setComentario(evento.target.value)}
            placeholder='Conte como foi sua experiência...'
            rows={4}
            maxLength={1000}
          />
        </div>

        <div className='flex items-center gap-2'>
          <Checkbox
            id='publica'
            checked={publica}
            onCheckedChange={(valor) => setPublica(valor === true)}
          />
          <Label htmlFor='publica' className='text-sm font-normal'>
            Permitir que meu comentário apareça no site
          </Label>
        </div>

        <Button
          className='w-full'
          onClick={enviar}
          disabled={enviando || nota === 0}
        >
          {enviando ? <Loader2 className='mr-2 size-4 animate-spin' /> : null}
          Enviar avaliação
        </Button>
      </CardContent>
    </Card>
  );
}
