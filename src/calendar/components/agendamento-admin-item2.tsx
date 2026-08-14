'use client';

import React, { useCallback } from 'react';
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
import { saveAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/save-agendamento';
import { updateAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/update-agendamento';
import { toast } from 'sonner';
import { useHorariosDisponiveis } from '@/hooks/use-horarios-disponiveis';
import { Skeleton } from '@/components/ui/skeleton';
import { fotoOuFallback } from '@/lib/images';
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

  // Horários calculados no servidor: expediente, jornada do profissional,
  // bloqueios, duração do serviço e agenda do Google.
  const {
    slots: timeList,
    carregando: carregandoHorarios,
    mensagem: mensagemIndisponibilidade
  } = useHorariosDisponiveis({
    funcionarioId: funcionario.id,
    servicoId: servico.id,
    data: date,
    ignorarAgendamentoId: agendamentoId || undefined
  });

  const handleSelectHour = useCallback((time: string) => {
    setHour(time);
  }, []);

  const handleSelectDate = useCallback((date: Date | undefined) => {
    setDate(date);
    setHour(undefined);
  }, []);

  const handleAgendamentoSubmit = async () => {
    setSubmitIsLoading(true);
    try {
      if (!date || !hour || !clienteId || !funcionario || !servico) {
        return;
      }

      const dateHour = Number(hour.split(':')[0]);
      const dateMinute = Number(hour.split(':')[1]);
      const selectedDate = setMinutes(setHours(date, dateHour), dateMinute);
      const resultado =
        agendamentoId !== ''
          ? await updateAgendamento({
              id: agendamentoId,
              servicoId: servico.id,
              funcionarioId: funcionario.id,
              data: selectedDate,
              usuarioId: clienteId
            })
          : await saveAgendamento({
              servicoId: servico.id,
              funcionarioId: funcionario.id,
              data: selectedDate,
              usuarioId: clienteId
            });

      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      toast.success('Agendamento salvo com sucesso.', {
        position: 'top-center'
      });

      setDate(undefined);
      setHour(undefined);
    } finally {
      setSubmitIsLoading(false);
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
        <div className='border-secondary border-b px-5 py-6'>
          {carregandoHorarios ? (
            <div className='flex flex-wrap gap-3'>
              {Array.from({ length: 6 }).map((_, indice) => (
                <Skeleton key={indice} className='h-9 w-20 rounded-full' />
              ))}
            </div>
          ) : timeList.length > 0 ? (
            <div className='flex flex-wrap gap-3'>
              {timeList.map((time) => (
                <Button
                  key={time}
                  onClick={() => handleSelectHour(time)}
                  variant={hour === time ? 'default' : 'outline'}
                  className='rounded-full text-sm font-bold'
                  type='button'
                >
                  {time}
                </Button>
              ))}
            </div>
          ) : (
            <p className='text-muted-foreground py-2 text-center text-sm'>
              {mensagemIndisponibilidade ??
                'Não há horários livres nesta data.'}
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
