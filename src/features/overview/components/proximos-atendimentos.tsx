'use client';

import Link from 'next/link';
import { format, isToday, isTomorrow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarClock } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { iniciais } from '@/lib/images';

import { ROTULOS_STATUS, type DashboardData } from '../types';

function rotuloData(data: Date) {
  if (isToday(data)) {
    return 'Hoje';
  }

  if (isTomorrow(data)) {
    return 'Amanhã';
  }

  return format(data, "d 'de' MMM", { locale: ptBR });
}

export function ProximosAtendimentos({
  atendimentos
}: {
  atendimentos: DashboardData['proximosAtendimentos'];
}) {
  return (
    <Card className='flex flex-col'>
      <CardHeader>
        <CardTitle>Próximos atendimentos</CardTitle>
        <CardDescription>Quem está chegando.</CardDescription>
      </CardHeader>
      <CardContent className='flex-1'>
        {atendimentos.length === 0 ? (
          <div className='flex h-full flex-col items-center justify-center gap-2 py-8 text-center'>
            <CalendarClock
              className='text-muted-foreground size-8'
              aria-hidden
            />
            <p className='font-medium'>Nenhum atendimento agendado</p>
            <p className='text-muted-foreground max-w-xs text-sm'>
              Assim que um cliente marcar horário, ele aparece aqui.
            </p>
          </div>
        ) : (
          <ul className='divide-border divide-y'>
            {atendimentos.map((atendimento) => {
              const data = new Date(atendimento.data);

              return (
                <li key={atendimento.id}>
                  <Link
                    href={`/admin/dashboard/agendamento?agendamento=${atendimento.id}`}
                    className='hover:bg-muted/50 -mx-2 flex items-center gap-3 rounded-md px-2 py-3 transition-colors'
                  >
                    <Avatar className='size-9 shrink-0'>
                      <AvatarImage
                        src={atendimento.cliente.foto ?? undefined}
                      />
                      <AvatarFallback>
                        {iniciais(atendimento.cliente.nome)}
                      </AvatarFallback>
                    </Avatar>

                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-medium'>
                        {atendimento.cliente.nome}
                      </p>
                      <p className='text-muted-foreground truncate text-xs'>
                        {atendimento.servico.nome} ·{' '}
                        {atendimento.funcionario.nome}
                      </p>
                    </div>

                    <div className='shrink-0 text-right'>
                      <p className='text-sm font-semibold tabular-nums'>
                        {format(data, 'HH:mm')}
                      </p>
                      <p className='text-muted-foreground text-xs'>
                        {rotuloData(data)}
                      </p>
                    </div>

                    <Badge
                      variant={
                        atendimento.status === 'CONFIRMADO'
                          ? 'default'
                          : 'secondary'
                      }
                      className='hidden shrink-0 sm:inline-flex'
                    >
                      {ROTULOS_STATUS[atendimento.status] ?? atendimento.status}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
