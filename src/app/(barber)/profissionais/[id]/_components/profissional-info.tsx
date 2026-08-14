import Image from 'next/image';

import { Star } from 'lucide-react';
import type { FuncionarioClientData } from '@/types/client-models';
import { fotoOuFallback } from '@/lib/images';

interface FuncionarioDetailsProps {
  funcionario: FuncionarioClientData;
  cargo?: string | null;
  bio?: string | null;
  /** `null` quando ainda não há avaliação ou a exibição está desligada. */
  avaliacao?: { media: number; total: number } | null;
}

export const FuncionarioInfo = ({
  funcionario,
  cargo,
  bio,
  avaliacao
}: FuncionarioDetailsProps) => {
  const foto = fotoOuFallback(funcionario.foto);

  return (
    <>
      <div className='relative h-64 w-full sm:hidden sm:h-fit'>
        <Image
          fill
          src={foto}
          alt={funcionario.nome}
          className='object-cover'
        />
      </div>

      <div className='relative mx-5 hidden h-[50vh] min-w-fit sm:block'>
        <Image
          fill
          src={foto}
          alt={funcionario.nome}
          className='rounded-xl object-cover sm:pt-10 lg:pt-0'
        />
      </div>

      <div className='border-secondary mb-6 flex flex-col gap-3 border-b px-5 py-3 pb-6 sm:flex-row sm:justify-between lg:border-transparent'>
        <div className='flex flex-col gap-2'>
          <h1 className='text-2xl font-bold tracking-tight sm:text-4xl'>
            {funcionario.nome}
          </h1>

          {cargo && (
            <p className='text-muted-foreground text-sm sm:text-base'>
              {cargo}
            </p>
          )}

          {bio && (
            <p className='text-muted-foreground max-w-prose text-sm leading-relaxed'>
              {bio}
            </p>
          )}
        </div>

        {avaliacao && (
          <div className='sm:bg-secondary/70 flex h-fit items-center gap-2 sm:flex-col sm:rounded-xl sm:px-4 sm:py-2'>
            <p className='flex items-center gap-1 text-sm sm:text-base'>
              <Star size={16} className='text-primary fill-primary' />
              {avaliacao.media.toFixed(1).replace('.', ',')}
            </p>
            <span className='text-muted-foreground text-sm'>
              ({avaliacao.total}{' '}
              {avaliacao.total === 1 ? 'avaliação' : 'avaliações'})
            </span>
          </div>
        )}
      </div>
    </>
  );
};
