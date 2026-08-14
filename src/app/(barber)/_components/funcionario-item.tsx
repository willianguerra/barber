import Image from 'next/image';

import { StarIcon } from 'lucide-react';
import Link from 'next/link';
import { Funcionario } from '@prisma/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fotoOuFallback } from '@/lib/images';

interface FuncionariosItemProps {
  funcionario: Funcionario;
}

export const FuncionariosItem = ({ funcionario }: FuncionariosItemProps) => {
  return (
    <>
      <Card className='group rounded-xl p-1'>
        <CardContent className='p-0'>
          <div className='relative flex h-40 w-full flex-4 overflow-hidden rounded-2xl'>
            <Image
              fill
              src={fotoOuFallback(funcionario.foto)}
              alt={funcionario.nome}
              className='object-fill transition-all group-hover:scale-105 group-hover:transition-all'
            />

            <Badge className='absolute top-2 left-2 flex gap-1 bg-purple-500/10 p-1 backdrop-blur-md'>
              <StarIcon className='text-primary fill-primary size-4' />
              <span>5,0</span>
            </Badge>
          </div>

          <div className='flex h-36 flex-3 flex-col items-stretch justify-between gap-1 p-2'>
            <div>
              <h2 className='truncate text-lg font-bold'>{funcionario.nome}</h2>
              <p className='text-sm text-gray-400'>{funcionario.telefone}</p>
            </div>

            <Link href={`/profissionais/${funcionario.id}`} passHref>
              <Button
                variant='secondary'
                className='hover:bg-primary mt-3 w-full transition-all hover:transition-all'
              >
                Reservar
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </>
  );
};
