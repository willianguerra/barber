'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar, Clock, User } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EditEventDialog } from '@/calendar/components/dialogs/edit-event-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { AcoesAgendamento } from '@/features/agendamentos/components/acoes-agendamento';
import { ROTULOS_STATUS } from '@/features/overview/types';

import type { IEvent } from '@/calendar/interfaces';

interface IProps {
  event: IEvent;
  children: React.ReactNode;
}

const VARIANTE_STATUS: Record<
  string,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  CONFIRMADO: 'default',
  CONCLUIDO: 'default',
  PENDENTE: 'secondary',
  CANCELADO: 'destructive',
  NAO_COMPARECEU: 'destructive'
};

export function EventDetailsDialog({ event, children }: IProps) {
  const [aberto, setAberto] = useState(false);
  const startDate = parseISO(event.startDate);
  const endDate = parseISO(event.endDate);

  const podeEditar = ['PENDENTE', 'CONFIRMADO'].includes(event.status);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            {event.servico.nome}
            <Badge variant={VARIANTE_STATUS[event.status] ?? 'secondary'}>
              {ROTULOS_STATUS[event.status] ?? event.status}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-4'>
          <div className='flex items-start gap-2'>
            <User className='mt-1 size-4 shrink-0' />
            <div>
              <p className='text-sm font-medium'>Responsável</p>
              <p className='text-muted-foreground text-sm'>
                {event.funcionario.nome}
              </p>
            </div>
          </div>

          <div className='flex items-start gap-2'>
            <User className='mt-1 size-4 shrink-0' />
            <div>
              <p className='text-sm font-medium'>Cliente</p>
              <p className='text-muted-foreground text-sm'>
                {event.usuario.nome}
              </p>
            </div>
          </div>

          <div className='flex items-start gap-2'>
            <Calendar className='mt-1 size-4 shrink-0' />
            <div>
              <p className='text-sm font-medium'>Início</p>
              <p className='text-muted-foreground text-sm'>
                {format(startDate, "dd 'de' MMMM 'de' yyyy, HH:mm", {
                  locale: ptBR
                })}
              </p>
            </div>
          </div>

          <div className='flex items-start gap-2'>
            <Clock className='mt-1 size-4 shrink-0' />
            <div>
              <p className='text-sm font-medium'>Fim</p>
              <p className='text-muted-foreground text-sm'>
                {format(endDate, 'HH:mm', { locale: ptBR })}
              </p>
            </div>
          </div>
        </div>

        <AcoesAgendamento
          agendamentoId={event.id}
          status={event.status}
          valor={event.valor}
          pagamento={event.pagamento}
          aoConcluirAcao={() => setAberto(false)}
        />

        {podeEditar ? (
          <DialogFooter>
            <EditEventDialog event={event}>
              <Button type='button' variant='outline'>
                Editar Agendamento
              </Button>
            </EditEventDialog>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
