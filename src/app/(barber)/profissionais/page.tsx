import type { Metadata } from 'next';
import { UserRound } from 'lucide-react';

import prisma from '@/lib/prisma';
import { Search } from '@/app/(barber)/_components/search';
import { FuncionariosItem } from '../_components/funcionario-item';

export const metadata: Metadata = {
  title: 'Profissionais'
};

export default async function ProfissionaisPage() {
  const funcionarios = await prisma.funcionario.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
  });

  return (
    <div className='mt-12 p-5 md:mt-0 lg:px-32'>
      <div className='2lg:hidden mt-2 mb-6'>
        <Search defaultSearch={{ search: '' }} />
      </div>

      <h1 className='mb-6 text-lg font-bold tracking-tight'>
        Nossos profissionais
      </h1>

      {funcionarios.length === 0 ? (
        <div className='border-border mx-auto max-w-md rounded-lg border border-dashed p-10 text-center'>
          <UserRound
            className='text-muted-foreground mx-auto mb-3 size-8'
            aria-hidden
          />
          <p className='font-medium'>Nenhum profissional disponível</p>
          <p className='text-muted-foreground mt-1 text-sm'>
            Assim que a equipe for cadastrada, os horários aparecem aqui.
          </p>
        </div>
      ) : (
        <div className='mt-6 mb-20 flex flex-wrap justify-center gap-6 lg:justify-start'>
          {funcionarios.map((funcionario) => (
            <div key={funcionario.id} className='w-60'>
              <FuncionariosItem funcionario={funcionario} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
