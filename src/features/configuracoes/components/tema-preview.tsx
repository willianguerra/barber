'use client';

import { useMemo } from 'react';
import { CalendarCheck, Star } from 'lucide-react';

import { cssDoTemaPreview } from '@/lib/theme';

type Props = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  borderRadius: string;
  nomeEmpresa: string;
  welcomeMessage?: string | null;
};

/**
 * Prévia isolada do tema.
 *
 * As variáveis são aplicadas em um escopo próprio (`data-tema-preview`) em vez
 * de `:root`, então mexer nos controles não repinta o painel inteiro enquanto o
 * administrador ainda está decidindo. O que se vê aqui é exatamente o que
 * `cssDoTema` vai gerar ao salvar.
 */
export function TemaPreview({
  primaryColor,
  secondaryColor,
  accentColor,
  borderRadius,
  nomeEmpresa,
  welcomeMessage
}: Props) {
  const css = useMemo(
    () =>
      cssDoTemaPreview({
        primaryColor,
        secondaryColor,
        accentColor,
        borderRadius
      }),
    [primaryColor, secondaryColor, accentColor, borderRadius]
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div
        data-tema-preview
        className='bg-background text-foreground border-border space-y-4 rounded-lg border p-5'
      >
        <div className='space-y-1'>
          <h3 className='text-lg font-bold tracking-tight'>{nomeEmpresa}</h3>
          <p className='text-muted-foreground text-sm'>
            {welcomeMessage?.trim() || 'Agende seu horário em poucos toques.'}
          </p>
        </div>

        <div className='bg-card text-card-foreground border-border space-y-3 rounded-[var(--radius)] border p-4'>
          <div className='flex items-center justify-between gap-3'>
            <div>
              <p className='font-semibold'>Corte + Barba</p>
              <p className='text-muted-foreground text-xs'>45 min</p>
            </div>
            <span className='bg-primary text-primary-foreground rounded-full px-2.5 py-1 text-xs font-semibold'>
              R$ 70,00
            </span>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <span className='bg-accent text-accent-foreground rounded-full px-2.5 py-1 text-xs font-medium'>
              Confirmado
            </span>
            <span className='bg-secondary text-secondary-foreground rounded-full px-2.5 py-1 text-xs font-medium'>
              Pago
            </span>
            <span className='text-muted-foreground inline-flex items-center gap-1 text-xs'>
              <Star
                className='fill-primary text-primary size-3.5'
                aria-hidden
              />
              4,9
            </span>
          </div>

          <input
            readOnly
            aria-label='Exemplo de campo'
            value='Cliente: João Silva'
            className='border-input bg-background focus-visible:ring-ring w-full rounded-[var(--radius)] border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none'
          />

          <div className='flex gap-2'>
            <button
              type='button'
              className='bg-primary text-primary-foreground rounded-[var(--radius)] px-3 py-2 text-sm font-medium'
            >
              <CalendarCheck className='mr-1.5 inline size-4' aria-hidden />
              Agendar
            </button>
            <button
              type='button'
              className='border-input text-foreground rounded-[var(--radius)] border px-3 py-2 text-sm font-medium'
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
