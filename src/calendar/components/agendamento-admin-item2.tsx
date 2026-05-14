/* eslint-disable no-console */
'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import Image from 'next/image';

import { ptBR } from 'date-fns/locale';
import { format, setHours, setMinutes } from 'date-fns';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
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
} from '@/app/(barber)/profissionais/[id]/_components/actions/get-day-agendamentos';
import { saveAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/save-agendamento';
import { generateDayTimeList } from '@/app/(barber)/profissionais/[id]/_components/helpers/hours';
import { updateAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/update-agendamento';
import { toast } from 'sonner';
import { DatePicker } from './date-picker';
import type {
  FuncionarioClientData,
  ServicoClientData
} from '@/types/client-models';

interface AgendamentoAdminItem2Props {
  funcionario: FuncionarioClientData;
  servico: ServicoClientData;
  clienteId: string;
  agendamentoId: string;
}

export const AgendamentoAdminItem2 = ({
  funcionario,
  servico,
  clienteId,
  agendamentoId
}: AgendamentoAdminItem2Props) => {
  const [date, setDate] = React.useState<Date | undefined>(undefined);
  const [hour, setHour] = React.useState<string | undefined>();

  const [submitIsLoading, setSubmitIsLoading] = React.useState(false);
  const [haveDayAgendamentos, setHaveDayAgendamentos] = React.useState<
    DayAgendamento[]
  >([]);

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
      if (!date || !hour || !clienteId || !funcionario || !servico) {
        return;
      }

      const dateHour = Number(hour.split(':')[0]);
      const dateMinute = Number(hour.split(':')[1]);
      const selectedDate = setMinutes(setHours(date, dateHour), dateMinute);
      if (agendamentoId !== '') {
        await updateAgendamento({
          id: agendamentoId,
          servicoId: servico.id,
          funcionarioId: funcionario.id,
          data: selectedDate,
          usuarioId: clienteId
        });
      } else {
        await saveAgendamento({
          servicoId: servico.id,
          funcionarioId: funcionario.id,
          data: selectedDate,
          usuarioId: clienteId
        });
      }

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
    <div className='h-(calc(100vh-200px)) w-full overflow-auto'>
      <div className='w-full'>
        <DatePicker
          mode='single'
          selected={date}
          onSelect={handleSelectDate}
          locale={ptBR}
          fromDate={new Date()}
        />
      </div>

      {date && (
        <div className='border-secondary flex gap-3 overflow-x-auto border-b px-5 py-6'>
          {timeList.length > 0 ? (
            timeList.map((time, index) => (
              <Button
                key={index}
                onClick={() => handleSelectHour(time)}
                variant={hour === time ? 'default' : 'outline'}
                className='rounded-full text-sm font-bold'
                type='button'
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
    </div>
  );
};
