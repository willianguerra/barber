'use client';

import { useSession } from 'next-auth/react';
import useSWR from 'swr';

import { fetcher } from '@/calendar/requests';
import Loading from '../loading';
import { AgendamentosSheet } from './_components/agendamento-list';

const AgendamentosPage = () => {
  const { data: session, status } = useSession();
  const userId = session?.user?.id;
  const { data, error, isLoading } = useSWR(
    userId ? `/api/agendamentos/${userId}` : null,
    fetcher
  );

  if (status === 'loading' || isLoading) return <Loading />;

  if (status === 'unauthenticated') {
    return (
      <div className='px-5 py-6 lg:px-32'>
        <p className='text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
          Faca login para ver seus agendamentos.
        </p>
      </div>
    );
  }

  if (error) return <p>Erro ao carregar os agendamentos.</p>;

  if (!data) return <Loading />;

  return (
    <div className='px-5 py-6 md:flex md:flex-col lg:px-32'>
      <h1 className='text-2xl font-bold'>Agendamentos</h1>

      {data.confirmedAgendamentos.length === 0 &&
      data.finishedAgendamentos.length === 0 ? (
        <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
          Voce nao possui agendamentos confirmado nem finalizado.
        </p>
      ) : (
        <>
          {data.confirmedAgendamentos.length === 0 ? (
            <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
              Voce nao possui agendamentos confirmados.
            </p>
          ) : (
            <AgendamentosSheet
              agendamentos={data.confirmedAgendamentos}
              title='Confirmados'
            />
          )}

          {data.finishedAgendamentos.length === 0 ? (
            <p className='mt-5 text-center text-lg font-bold tracking-wide text-gray-400 uppercase'>
              Voce nao possui agendamentos finalizados.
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
  );
};

export default AgendamentosPage;
