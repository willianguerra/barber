'use client';

import React from 'react';
import Image from 'next/image';

import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTrigger
} from './ui/sheet';

import { CancelarAgendamento } from './actions/cancelar-agendamento';
import { fotoOuFallback, iniciais } from '@/lib/images';

import { format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from './ui/dialog';
import { toast } from 'sonner';
import type { AgendamentoItemData } from '@/types/client-models';

interface AgendamentoItemProps {
  agendamento: AgendamentoItemData;
}

export const AgendamentoItem = ({ agendamento }: AgendamentoItemProps) => {
  const agendamentoDate = new Date(agendamento.data);
  const isAgendamentoPast = isPast(agendamentoDate);

  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isConfirming, setIsConfirming] = React.useState(false);
  const [submitIsLoading, setSubmitIsLoading] = React.useState(false);

  const handleOpenConfirm = () => {
    setIsConfirming(true);
  };

  const handleCancelAgendamento = async () => {
    setSubmitIsLoading(true);
    setIsSheetOpen(false);

    try {
      const resultado = await CancelarAgendamento(agendamento.id);

      if (!resultado.ok) {
        // Prazo de cancelamento estourado, política desligada etc.
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setIsConfirming(false);
      toast.success('Sua reserva foi cancelada com sucesso.', {
        position: 'top-center'
      });
    } finally {
      setSubmitIsLoading(false);
    }
  };

  return (
    <>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <button className='min-w-full'>
            <Card>
              <CardContent
                className={
                  isAgendamentoPast ? 'flex p-0 grayscale' : 'flex p-0'
                }
              >
                <div className='flex flex-3 flex-col items-start gap-2 p-5'>
                  <Badge className='text-primary w-fit bg-[#221C3D] hover:bg-[#221C3D]'>
                    {isAgendamentoPast ? 'Finalizado' : 'Confirmado'}
                  </Badge>

                  <h2 className='2md:text-lg text-lg font-bold sm:text-xs'>
                    {agendamento.servico.nome}
                  </h2>

                  <div className='flex items-center gap-2 text-center'>
                    <Avatar className='size-8'>
                      <AvatarImage
                        src={agendamento.funcionario.foto ?? undefined}
                      />
                      <AvatarFallback>
                        {iniciais(agendamento.funcionario.nome)}
                      </AvatarFallback>
                    </Avatar>

                    <h3 className='2md:text-base text-base sm:text-xs'>
                      {agendamento.funcionario.nome}
                    </h3>
                  </div>
                </div>

                <div className='border-secondary flex flex-1 flex-col items-center justify-center gap-1 border-l p-5'>
                  <p className='capitalize'>
                    {format(agendamentoDate, 'MMMM', {
                      locale: ptBR
                    })}
                  </p>

                  <p className='text-4xl'>{format(agendamentoDate, 'dd')}</p>

                  <p>{format(agendamentoDate, 'HH:mm')}</p>
                </div>
              </CardContent>
            </Card>
          </button>
        </SheetTrigger>

        <SheetContent className='p-0'>
          <SheetHeader className='border-secondary border-b p-5 text-left'>
            <h2 className='text-lg font-bold'>Detalhes da Reserva</h2>
          </SheetHeader>

          <div
            className={
              isAgendamentoPast
                ? 'flex flex-col gap-6 px-5 pt-6 grayscale'
                : 'flex flex-col gap-6 px-5 pt-6'
            }
          >
            <div className='group relative h-48 w-full cursor-default overflow-hidden rounded-b-2xl'>
              <Image
                fill
                src={'/fswbackground-map.png'}
                alt='Mapa do local da reserva'
                className='object-cover transition-all group-hover:scale-125 group-hover:transition-all'
              />

              <div className='to-background absolute flex h-full w-full items-end bg-linear-to-t from-transparent px-5'>
                <Card className='mx-auto mb-4 h-fit w-fit'>
                  <CardContent className='flex items-center justify-center gap-4 p-2'>
                    <Avatar className='size-8 md:size-12'>
                      <AvatarImage
                        src={fotoOuFallback(agendamento.funcionario.foto)}
                      />
                    </Avatar>

                    <div className='flex flex-col'>
                      <h3 className='text-base font-bold text-white md:text-lg'>
                        {agendamento.funcionario.nome}
                      </h3>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className='flex flex-col gap-4'>
              <Badge className='text-primary w-fit bg-[#221C3D] hover:bg-[#221C3D]'>
                {isAgendamentoPast ? 'Finalizado' : 'Confirmado'}
              </Badge>

              <Card>
                <CardContent className='flex flex-col gap-4 px-2 py-4'>
                  <div className='flex items-center justify-between'>
                    <h2 className='font-bold'>{agendamento.servico.nome}</h2>

                    <h3 className='text-sm font-bold uppercase'>
                      {Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(agendamento.valor ?? agendamento.servico.preco)}
                    </h3>
                  </div>

                  <div className='flex items-center justify-between'>
                    <h3 className='text-gray-400'>Data</h3>

                    <p className='flex gap-1 capitalize'>
                      {format(agendamentoDate, 'dd', {
                        locale: ptBR
                      })}

                      <span className='normal-case'>de</span>

                      {format(agendamentoDate, 'MMMM', {
                        locale: ptBR
                      })}
                    </p>
                  </div>

                  <div className='flex items-center justify-between'>
                    <h3 className='text-gray-400'>Horário</h3>

                    <p>{format(agendamentoDate, 'HH:mm')}</p>
                  </div>

                  <div className='flex items-center justify-between'>
                    <h3 className='text-gray-400'>Barbearia</h3>

                    <p>{agendamento.funcionario.nome}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <SheetFooter className='absolute bottom-0 w-full gap-2 p-5'>
            <SheetClose asChild>
              <Button variant={'secondary'} className='w-full'>
                Voltar
              </Button>
            </SheetClose>

            <Button
              variant={'destructive'}
              onClick={handleOpenConfirm}
              className={isAgendamentoPast ? 'hidden' : 'w-full'}
            >
              Cancelar reserva
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={isConfirming} onOpenChange={setIsConfirming}>
        <DialogContent className='flex w-fit flex-col items-center justify-center rounded-lg border-none'>
          <DialogHeader className='space-y-4'>
            <DialogTitle className='text-center capitalize'>
              Cancelar Reserva
            </DialogTitle>
            <DialogDescription className='text-center text-gray-400'>
              Tem certeza que deseja cancelar esse agendamento? <br /> Essa ação
              não poderá ser desfeita.
            </DialogDescription>
          </DialogHeader>

          <div className='flex w-full justify-between gap-4'>
            <DialogClose asChild>
              <Button
                variant={'secondary'}
                className='flex w-full min-w-32 items-center justify-center gap-2 font-bold'
              >
                Voltar
              </Button>
            </DialogClose>

            <Button
              variant={'destructive'}
              onClick={handleCancelAgendamento}
              className='flex w-full min-w-32 items-center justify-center gap-2 font-bold'
              disabled={submitIsLoading}
            >
              {submitIsLoading ? (
                <p className='flex items-center justify-center gap-1'>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Carregando...
                </p>
              ) : (
                <p>Cancelar</p>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
