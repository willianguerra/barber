'use client';

import React, { useCallback } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';

import { ptBR } from 'date-fns/locale';
import { format, setHours, setMinutes } from 'date-fns';

import { saveAgendamento } from './actions/save-agendamento';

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
import { toast } from 'sonner';
import type {
  FuncionarioClientData,
  ServicoClientData
} from '@/types/client-models';
import { fotoOuFallback } from '@/lib/images';
import { useHorariosDisponiveis } from '@/hooks/use-horarios-disponiveis';
import { Skeleton } from '@/components/ui/skeleton';

interface ServicoItemProps {
  funcionario: FuncionarioClientData;
  servico: ServicoClientData;
  isAuth?: boolean;
  /** Vêm de Configurações → Agenda. */
  exibirPreco?: boolean;
  exibirDuracao?: boolean;
}

export const ServicoItem = ({
  funcionario,
  servico,
  isAuth,
  exibirPreco = true,
  exibirDuracao = true
}: ServicoItemProps) => {
  const { data, status } = useSession();
  const isAuthenticated = status === 'authenticated' || isAuth;

  const [date, setDate] = React.useState<Date | undefined>(undefined);
  const [hour, setHour] = React.useState<string | undefined>();

  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isUserAuth, setUserAuth] = React.useState(false);
  const [submitIsLoading, setSubmitIsLoading] = React.useState(false);

  const handleReserveServico = () => {
    if (!isAuthenticated) {
      setUserAuth(true);
      return;
    }
    setIsSheetOpen(true);
  };

  // Os horários vêm do servidor, que é quem conhece expediente, jornada do
  // profissional, bloqueios, duração do serviço e a agenda do Google.
  const {
    slots: timeList,
    carregando: carregandoHorarios,
    mensagem: mensagemIndisponibilidade
  } = useHorariosDisponiveis({
    funcionarioId: funcionario.id,
    servicoId: servico.id,
    data: date
  });

  const handleSelectHour = useCallback((time: string) => {
    setHour(time);
  }, []);

  const handleSelectDate = useCallback((date: Date | undefined) => {
    setDate(date);
    setHour(undefined);
  }, []);

  const handleAgendamentoSubmit = async () => {
    if (!date || !hour || !data?.user) {
      return;
    }

    setSubmitIsLoading(true);

    try {
      const dateHour = Number(hour.split(':')[0]);
      const dateMinute = Number(hour.split(':')[1]);
      const selectedDate = setMinutes(setHours(date, dateHour), dateMinute);

      const resultado = await saveAgendamento({
        servicoId: servico.id,
        funcionarioId: funcionario.id,
        data: selectedDate,
        usuarioId: (data.user as { id: string }).id
      });

      // O servidor revalida o horário na hora de gravar; se alguém pegou o
      // slot nesse meio-tempo, a explicação vem de lá.
      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setIsSheetOpen(false);
      toast.success('Sua reserva foi agendada com sucesso.', {
        position: 'top-center'
      });

      setDate(undefined);
      setHour(undefined);
    } finally {
      setSubmitIsLoading(false);
    }
  };

  return (
    <Card className='group flex items-center gap-3 p-3'>
      <div className='relative flex size-32 flex-2 overflow-hidden rounded-lg'>
        <Image
          width={128}
          height={128}
          src={fotoOuFallback(servico.foto)}
          alt={servico.nome}
          className='object-fill transition-all group-hover:scale-105 group-hover:transition-all'
        />
      </div>

      <div className='flex flex-4 flex-col justify-between gap-1'>
        <h2 className='font-bold tracking-tight'>{servico.nome}</h2>
        {exibirDuracao && (
          <p className='text-muted-foreground text-sm'>{servico.duracao} min</p>
        )}

        <div className='mt-2 flex items-center justify-between gap-2'>
          {exibirPreco ? (
            <span className='text-primary text-sm font-bold uppercase'>
              {Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
              }).format(Number(servico.preco))}
            </span>
          ) : (
            <span />
          )}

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
                <div className='border-secondary border-b px-5 py-6'>
                  {carregandoHorarios ? (
                    <div className='flex gap-3 overflow-hidden'>
                      {Array.from({ length: 5 }).map((_, indice) => (
                        <Skeleton
                          key={indice}
                          className='h-9 w-20 shrink-0 rounded-full'
                        />
                      ))}
                    </div>
                  ) : timeList.length > 0 ? (
                    <div className='flex gap-3 overflow-x-auto [&::-webkit-scrollbar]:hidden'>
                      {timeList.map((time) => (
                        <Button
                          key={time}
                          onClick={() => handleSelectHour(time)}
                          variant={hour === time ? 'default' : 'outline'}
                          className='shrink-0 rounded-full text-sm font-bold'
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
