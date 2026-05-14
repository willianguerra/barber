import Image from 'next/image';

import { MapPin, Star } from 'lucide-react';
import type { FuncionarioClientData } from '@/types/client-models';

interface FuncionarioDetailsProps {
  funcionario: FuncionarioClientData;
}

export const FuncionarioInfo = ({ funcionario }: FuncionarioDetailsProps) => {
  return (
    <>
      <div className='relative h-64 w-full sm:hidden sm:h-fit'>
        <Image
          fill
          src={funcionario.foto}
          alt={funcionario.nome}
          className='object-cover'
        />
      </div>

      <div className='relative mx-5 hidden h-[50vh] min-w-fit sm:block'>
        <Image
          fill
          src={funcionario.foto}
          alt={funcionario.nome}
          className='rounded-xl object-cover sm:pt-10 lg:pt-0'
        />
      </div>

      <div className='border-secondary mb-6 flex flex-col gap-2 border-b px-5 py-3 pb-6 sm:flex-row sm:justify-between lg:border-transparent'>
        <div className='flex flex-col gap-2'>
          <h1 className='text-2xl font-bold tracking-tight sm:text-4xl'>
            {funcionario.nome}
          </h1>

          <p className='flex items-center gap-2 text-sm sm:text-base'>
            <MapPin size={16} className='text-primary fill-primary' />
            {funcionario.telefone}
          </p>
        </div>

        <div className='sm:bg-secondary/70 flex items-center gap-2 sm:flex-col sm:rounded-xl sm:px-4 sm:py-2'>
          <p className='flex items-center gap-1 text-sm sm:scale-125 sm:text-base'>
            <Star size={16} className='text-primary fill-primary' />
            5.0
          </p>
          <span className='text-sm'>(889 avaliações)</span>
        </div>
      </div>
    </>
  );
};
