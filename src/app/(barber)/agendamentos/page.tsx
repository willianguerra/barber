'use client';

import { useSession } from 'next-auth/react';
import { SearchHeader } from '@/components/search-header';
import { AgendamentosSheet } from './_components/agendamento-list';
import useSWR from 'swr';
import { fetcher } from '@/calendar/requests';
import Loading from '../loading';

const AgendamentosPage = () => {
  const { data: session } = useSession();
  const { data, error, isLoading } = useSWR(
    `/api/agendamentos/${(session?.user as any).id}`,
    fetcher
  );

  if (isLoading) return <Loading />;

  if (error) return <p>Erro ao carregar os agendamentos.</p>;

  return (
    <div>
      <SearchHeader />
      <div className='px-5 py-6 md:flex md:flex-col lg:px-32'>
        <h1 className='text-2xl font-bold'>Agendamentos</h1>

        {data.confirmedAgendamentos.length === 0 &&
        data.finishedAgendamentos.length === 0 ? (
          <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
            Você não possui agendamentos confirmado nem finalizado.
          </p>
        ) : (
          <>
            {data.confirmedAgendamentos.length === 0 ? (
              <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
                Você não possui agendamentos confirmados.
              </p>
            ) : (
              <AgendamentosSheet
                agendamentos={data.confirmedAgendamentos}
                title='Confirmados'
              />
            )}

            {data.finishedAgendamentos.length === 0 ? (
              <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
                Você não possui agendamentos finalizados.
              </p>
            ) : (
              <AgendamentosSheet
                agendamentos={data.finishedAgendamentos}
                title='Finalizados'
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AgendamentosPage;
