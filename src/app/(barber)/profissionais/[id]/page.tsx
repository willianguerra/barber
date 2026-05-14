'use server';
import Image from 'next/image';

import prisma from '@/lib/prisma';

import { Button } from '@/components/ui/button';
import { FuncionarioInfo } from './_components/profissional-info';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage } from '@/components/ui/avatar';
import { Smartphone } from 'lucide-react';
import Link from 'next/link';

import { redirect } from 'next/navigation';

import { ServicoItem } from './_components/servico-item';
import CopyButton from '@/components/copy-button';
import { auth } from '@/lib/auth';
import { serializeServico } from '@/lib/client-serializers';

type FuncionarioPageProps = {
  params: Promise<{ id: string }>;
};

async function FuncionarioDetails({ params }: FuncionarioPageProps) {
  const { id } = await params;

  const session = await auth();

  const funcionario = await prisma.funcionario.findFirst({
    where: {
      id: id,
      ativo: true
    },
    include: {
      servicos: {
        where: {
          ativo: true
        }
      }
    }
  });

  if (!funcionario) {
    return redirect('/');
  }

  const funcionarioClient = {
    id: funcionario.id,
    nome: funcionario.nome,
    email: funcionario.email,
    foto: funcionario.foto,
    telefone: funcionario.telefone,
    ativo: funcionario.ativo
  };

  const servicos = funcionario.servicos.map((servico) =>
    serializeServico(servico)
  );

  return (
    <div className='2lg:flex-row mb-20 flex flex-col gap-2 lg:px-32 lg:pt-10'>
      <div className='2lg:flex-[5] xl:flex-7'>
        <FuncionarioInfo funcionario={funcionarioClient} />

        <div className='flex flex-col gap-6'>
          <div className='2lg:hidden flex gap-3 px-5'>
            <Button variant={'default'}>Serviços</Button>

            {/* <Button variant={'outline'}>informações</Button> */}
          </div>

          <div className='flex flex-col gap-4 px-5 lg:grid lg:grid-cols-2 2xl:grid-cols-3'>
            {servicos.map((servico) => (
              <ServicoItem
                key={servico.id}
                funcionario={funcionarioClient}
                servico={servico}
                isAuth={!!session?.user}
              />
            ))}
          </div>
        </div>
      </div>

      <div className='2lg:flex 2lg:flex-[2] hidden px-5 lg:px-0'>
        <Card className='h-full w-full rounded-xl border-transparent'>
          <CardContent className='flex flex-col gap-4 p-3'>
            <div className='flex flex-col gap-6'>
              <div className='group relative h-48 w-full cursor-default overflow-hidden rounded-b-2xl'>
                <Image
                  fill
                  src={'/fswbackground-map.png'}
                  alt='Mapa do local da reserva'
                  className='object-cover transition-all group-hover:scale-125 group-hover:transition-all'
                />

                <div className='from-card absolute flex h-full w-full items-end bg-linear-to-b to-transparent px-5'>
                  <Card className='mx-auto mb-4 w-full'>
                    <CardContent className='flex items-center justify-stretch gap-4 p-2'>
                      <Avatar className='size-8 md:size-12'>
                        <AvatarImage
                          src={
                            funcionario.foto && funcionario.foto.trim() !== ''
                              ? funcionario.foto
                              : 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
                          }
                        />
                      </Avatar>

                      <div className='flex flex-col'>
                        <h3 className='text-base font-bold text-white md:text-lg'>
                          {funcionario.nome}
                        </h3>
                        <p className='text-xs text-gray-400 md:text-sm'>
                          {funcionario.telefone}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className='flex flex-col gap-6'>
                <div className='space-y-2'>
                  <h2 className='text-lg font-bold tracking-tight uppercase'>
                    Sobre Nós
                  </h2>
                  <p className='text-justify leading-5 tracking-tight text-gray-400'>
                    Bem-vindo à nossa barbearia, onde tradição encontra estilo.
                    Nossa equipe de mestres barbeiros transforma cortes de
                    cabelo e barbas em obras de arte. Em um ambiente acolhedor,
                    promovemos confiança, estilo e uma comunidade unida.
                  </p>
                </div>

                <div className='border-secondary space-y-4 border-y py-5'>
                  <div className='flex items-center justify-between'>
                    <h3 className='flex gap-2'>
                      <Smartphone size={24} />
                      &#40;11&#41; 99999-9999
                    </h3>

                    <Button variant='secondary'>
                      <CopyButton textToCopy={'(11) 99999-9999'}>
                        Copiar
                      </CopyButton>
                    </Button>
                  </div>

                  <div className='flex items-center justify-between'>
                    <h3 className='flex gap-2'>
                      <Smartphone size={24} />
                      &#40;11&#41; 92929-9292
                    </h3>

                    <Button variant='secondary'>
                      <CopyButton textToCopy={'(11) 92929-9292'}>
                        Copiar
                      </CopyButton>
                    </Button>
                  </div>
                </div>

                <div className='border-secondary space-y-2 border-b pb-5'>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Domingo</p>
                    <span>Fechado</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Segunda-Feira</p>
                    <span>09:00 - 21:00</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Terça-Feira</p>
                    <span>09:00 - 21:00</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Quarta-Feira</p>
                    <span>09:00 - 21:00</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Quinta-Feira</p>
                    <span>09:00 - 21:00</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Sexta-Feira</p>
                    <span>09:00 - 21:00</span>
                  </div>
                  <div className='flex justify-between'>
                    <p className='text-gray-400'>Sábado</p>
                    <span>Fechado</span>
                  </div>
                </div>

                <div className='flex items-center justify-between py-6'>
                  <h2>Em parceria com</h2>
                  <Link
                    href={'/'}
                    prefetch={true}
                    className='flex items-center gap-4'
                  >
                    <Image
                      src='/logo_blue.png'
                      alt='stack barber'
                      width={40}
                      height={18}
                    />
                    <span className='text-2xl'>stack barber</span>
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default FuncionarioDetails;
