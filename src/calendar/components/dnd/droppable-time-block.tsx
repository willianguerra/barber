'use client';

import { useDrop } from 'react-dnd';

import { cn } from '@/lib/utils';
import { ItemTypes } from '@/calendar/components/dnd/draggable-event';

import type { IEvent } from '@/calendar/interfaces';
import { updateAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/update-agendamento';

interface DroppableTimeBlockProps {
  date: Date;
  hour: number;
  minute: number;
  children: React.ReactNode;
}

export function DroppableTimeBlock({
  date,
  hour,
  minute,
  children
}: DroppableTimeBlockProps) {
  const [{ isOver, canDrop }, drop] = useDrop(
    () => ({
      accept: ItemTypes.EVENT,
      drop: (item: { event: IEvent }) => {
        const droppedEvent = item.event;
        const newStartDate = new Date(date);
        newStartDate.setHours(hour, minute, 0, 0);

        updateAgendamento({
          ...droppedEvent,
          data: newStartDate.toISOString(),
          usuarioId: item.event.usuario.id,
          funcionarioId: item.event.funcionario.id,
          servicoId: item.event.servico.id,
          id: item.event.id
        });

        return { moved: true };
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop()
      })
    }),
    [date, hour, minute, updateAgendamento]
  );

  return (
    <div
      ref={drop as unknown as React.RefObject<HTMLDivElement>}
      className={cn('h-[24px]', isOver && canDrop && 'bg-accent/50')}
    >
      {children}
    </div>
  );
}
