import Image from 'next/image';
import Link from 'next/link';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { Search } from './_components/search';
import { FuncionariosItem } from './_components/funcionario-item';
import { WelcomeForUser } from './_components/welcome-user';

import { ScrollArrowToRight } from '@/components/scroll-animate-arrow';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { AgendamentoItem } from '@/components/agendamento-item';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import { serializeAgendamento } from '@/lib/client-serializers';

export default async function Home() {
  const session = await auth();

  const [funcionarios, confirmedAgendamentosData] = await Promise.all([
    prisma.funcionario.findMany({
      where: {
        ativo: true
      }
    }),
    session
      ? await prisma.agendamento.findMany({
          where: {
            usuarioId: (session?.user as any).id,
            status: {
              in: [...ACTIVE_AGENDAMENTO_STATUSES]
            },
            data: {
              gte: new Date()
            }
          },
          include: {
            servico: true,
            funcionario: true
          }
        })
      : Promise.resolve([])
  ]);

  const confirmedAgendamentos = confirmedAgendamentosData.map((agendamento) =>
    serializeAgendamento(agendamento)
  );

  return (
    <div className='flex flex-col gap-6'>
      <div className='lg:bg-background/60 relative'>
        <Image
          src='/background-fswbarber.jpeg'
          alt={'imagem de fundo!'}
          fill
          className='-z-10 hidden object-cover object-top-left lg:block lg:opacity-30'
        />

        <div className='2md:flex-row flex flex-col gap-12 sm:pt-5 lg:px-32 lg:py-16'>
          <div className='2md:max-w-[500px] flex flex-4 flex-col justify-between space-y-4'>
            <div className='space-y-8'>
              <div className='space-y-2 px-5 pt-5 sm:pt-0 lg:px-0'>
                <WelcomeForUser />

                <p className='flex gap-1 capitalize'>
                  {format(new Date(), "EEEE',' d", {
                    locale: ptBR
                  })}
                  <span className='normal-case'>de</span>
                  {format(new Date(), 'MMMM', {
                    locale: ptBR
                  })}
                </p>
              </div>

              <div className='space-y-3 px-5 lg:px-0'>
                <Search />

                <Button asChild size='lg' className='w-full sm:w-auto'>
                  <Link href='/agendar'>
                    <CalendarPlus className='mr-2 size-5' />
                    Agendar horário
                  </Link>
                </Button>
              </div>
            </div>

            {session?.user && (
              <div className='relative flex flex-col gap-2 px-5 lg:px-0'>
                <h2 className='text-lg text-gray-400 uppercase sm:text-sm'>
                  Agendamentos confirmados
                </h2>

                <div className='flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden'>
                  {confirmedAgendamentos.length === 0 ? (
                    <p className='bg-background border-secondary/70 mt-5 rounded-lg border p-6 text-center tracking-wide text-gray-400 uppercase'>
                      Você não possui agendamentos confirmados.
                    </p>
                  ) : (
                    <>
                      {confirmedAgendamentos.map((agendamento) => (
                        <AgendamentoItem
                          key={agendamento.id}
                          agendamento={agendamento}
                        />
                      ))}
                      <ScrollArrowToRight className='z-50 hidden lg:block' />
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className='relative flex min-w-80 flex-6 flex-col gap-2'>
            <h2 className='px-5 text-lg text-gray-400 uppercase sm:text-sm lg:px-0'>
              Recomendados
            </h2>

            <div className='flex gap-4 overflow-x-auto pl-5 lg:px-0 [&::-webkit-scrollbar]:hidden'>
              {funcionarios.map((funcionarios: any) => (
                <div
                  key={funcionarios.id}
                  className='mb-10 min-w-48 sm:min-w-60'
                >
                  <FuncionariosItem funcionario={funcionarios} />
                </div>
              ))}
            </div>
            <ScrollArrowToRight className='hidden lg:block' />
          </div>
        </div>
      </div>
    </div>
  );
}
