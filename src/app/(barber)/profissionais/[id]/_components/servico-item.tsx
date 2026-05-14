/* eslint-disable no-console */
'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';

import { ptBR } from 'date-fns/locale';
import { format, setHours, setMinutes } from 'date-fns';

import { saveAgendamento } from './actions/save-agendamento';
import { generateDayTimeList } from './helpers/hours';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SignInDialog } from '@/components/signin-dialog';
import { Dialog } from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';

import { Loader2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import {
  getDayAgendamentos,
  type DayAgendamento
} from './actions/get-day-agendamentos';
import { toast } from 'sonner';
import type {
  FuncionarioClientData,
  ServicoClientData
} from '@/types/client-models';

interface ServicoItemProps {
  funcionario: FuncionarioClientData;
  servico: ServicoClientData;
  isAuth?: boolean;
}

export const ServicoItem = ({
  funcionario,
  servico,
  isAuth
}: ServicoItemProps) => {
  const { data, status } = useSession();
  const isAuthenticated = status === 'authenticated' || isAuth;

  const [date, setDate] = React.useState<Date | undefined>(undefined);
  const [hour, setHour] = React.useState<string | undefined>();

  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isUserAuth, setUserAuth] = React.useState(false);
  const [submitIsLoading, setSubmitIsLoading] = React.useState(false);
  const [haveDayAgendamentos, setHaveDayAgendamentos] = React.useState<
    DayAgendamento[]
  >([]);

  const handleReserveServico = () => {
    if (!isAuthenticated) {
      setUserAuth(true);
      return;
    }
    setIsSheetOpen(true);
  };

  const timeList = useMemo(() => {
    if (!date) {
      return [];
    }

    const now = new Date(); // data atual do dispositivo do usuário.

    return generateDayTimeList(date).filter((time) => {
      const timeHour = Number(time.split(':')[0]);
      const timeMinute = Number(time.split(':')[1]);

      // se a data for a data atual e o horário for anterior ao horário atual, vai removê-lo da lista. (implementação minha)
      if (
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      ) {
        if (
          now.getHours() > timeHour ||
          (now.getHours() === timeHour && now.getMinutes() > timeMinute)
        ) {
          return false;
        }
      }

      const agendamento = haveDayAgendamentos.find((agendamento) => {
        const agendamentoDate = new Date(agendamento.data);
        const agendamentoHour = agendamentoDate.getHours();
        const agendamentoMinute = agendamentoDate.getMinutes();

        return agendamentoHour === timeHour && agendamentoMinute === timeMinute;
      });

      if (!agendamento) {
        return true;
      }

      return false;
    });
  }, [date, haveDayAgendamentos]);

  const handleSelectHour = useCallback((time: string) => {
    setHour(time);
  }, []);

  const handleSelectDate = useCallback((date: Date | undefined) => {
    setDate(date);
    setHour(undefined);
  }, []);

  useEffect(() => {
    if (!date) {
      return;
    }

    const refreshAvailableHours = async () => {
      const dayAgendamentos = await getDayAgendamentos(funcionario.id, date);

      setHaveDayAgendamentos(dayAgendamentos);
    };

    refreshAvailableHours();
  }, [date, funcionario.id]);

  const handleAgendamentoSubmit = async () => {
    event?.preventDefault();
    setSubmitIsLoading(true);
    try {
      if (!date || !hour || !data?.user) {
        return;
      }

      const dateHour = Number(hour.split(':')[0]);
      const dateMinute = Number(hour.split(':')[1]);
      const selectedDate = setMinutes(setHours(date, dateHour), dateMinute);

      await saveAgendamento({
        servicoId: servico.id,
        funcionarioId: funcionario.id,
        data: selectedDate,
        usuarioId: (data?.user as any).id
      });

      setIsSheetOpen(false);
      toast('Sua reserva foi agendada com sucesso.', {
        position: 'top-center'
      });

      setDate(undefined);
      setHour(undefined);
    } catch (error) {
      console.error(error);
    } finally {
      setTimeout(() => {
        setSubmitIsLoading(false);
      }, 4000);
    }
  };

  return (
    <Card className='group flex items-center gap-3 p-3'>
      <div className='relative flex size-32 flex-2 overflow-hidden rounded-lg'>
        <Image
          width={128}
          height={128}
          src={
            servico.foto ??
            'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
          }
          alt={servico.nome}
          className='object-fill transition-all group-hover:scale-105 group-hover:transition-all'
        />
      </div>

      <div className='flex flex-4 flex-col justify-between gap-1'>
        <h2 className='font-bold tracking-tight'>{servico.nome}</h2>
        <p className='text-sm text-gray-400'>{servico.duracao}</p>

        <div className='mt-2 flex items-center justify-between'>
          <span className='text-primary text-sm font-bold uppercase'>
            {Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL'
            }).format(Number(servico.preco))}
          </span>

          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <Button
              variant={'secondary'}
              onClick={handleReserveServico}
              className='hover:bg-primary font-bold transition-all hover:transition-all'
            >
              Reservar
            </Button>

            <SheetContent className='p-0'>
              <SheetHeader className='border-secondary border-b p-5 text-left'>
                <SheetTitle>Fazer Reserva</SheetTitle>
              </SheetHeader>

              <div className='border-secondary border-b py-2'>
                <Calendar
                  mode='single'
                  selected={date}
                  onSelect={handleSelectDate}
                  locale={ptBR}
                  fromDate={new Date()}
                />
              </div>

              {date && (
                <div className='border-secondary flex gap-3 overflow-x-auto border-b px-5 py-6 [&::-webkit-scrollbar]:hidden'>
                  {timeList.length > 0 ? (
                    timeList.map((time, index) => (
                      <Button
                        key={index}
                        onClick={() => handleSelectHour(time)}
                        variant={hour === time ? 'default' : 'outline'}
                        className='rounded-full text-sm font-bold'
                      >
                        {time}
                      </Button>
                    ))
                  ) : (
                    <p className='mx-auto py-2 text-center text-gray-400 uppercase'>
                      Sem datas disponíveis!
                    </p>
                  )}
                </div>
              )}

              {date && (
                <Card className='m-6'>
                  <CardContent className='flex flex-col gap-4 px-2 py-4'>
                    <div className='flex items-center justify-between'>
                      <h2 className='font-bold'>{servico.nome}</h2>

                      <h3 className='text-sm font-bold uppercase'>
                        {Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(Number(servico.preco))}
                      </h3>
                    </div>

                    <div className='flex items-center justify-between'>
                      <h3 className='text-gray-400'>Data</h3>

                      <p className='flex gap-1 capitalize'>
                        {format(date, 'dd', {
                          locale: ptBR
                        })}

                        <span className='normal-case'>de</span>

                        {format(date, 'MMMM', {
                          locale: ptBR
                        })}
                      </p>
                    </div>

                    <div className='flex items-center justify-between'>
                      <h3 className='text-gray-400'>Horário</h3>

                      {hour ? <p>{hour}</p> : <p>Selecione um Horário</p>}
                    </div>

                    <div className='flex items-center justify-between'>
                      <h3 className='text-gray-400'>Barbearia</h3>

                      <p>{funcionario.nome}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              <SheetFooter className='absolute bottom-0 w-full p-5'>
                <Button
                  onClick={handleAgendamentoSubmit}
                  className='w-full'
                  disabled={!date || !hour || submitIsLoading}
                >
                  {submitIsLoading ? (
                    <p className='flex items-center justify-center gap-1'>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      Carregando...
                    </p>
                  ) : (
                    <p>Confirmar</p>
                  )}
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Dialog open={isUserAuth} onOpenChange={setUserAuth}>
            <SignInDialog onAuthenticated={() => setUserAuth(false)} />
          </Dialog>
        </div>
      </div>
    </Card>
  );
};
