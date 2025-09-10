'use client';

import { useDrop } from 'react-dnd';
import { parseISO } from 'date-fns';

import { cn } from '@/lib/utils';
import { ItemTypes } from '@/calendar/components/dnd/draggable-event';

import type { IEvent, ICalendarCell } from '@/calendar/interfaces';
import { updateAgendamento } from '@/app/(barber)/profissionais/[id]/_components/actions/update-agendamento';

interface DroppableDayCellProps {
  cell: ICalendarCell;
  children: React.ReactNode;
}

export function DroppableDayCell({ cell, children }: DroppableDayCellProps) {
  const [{ isOver, canDrop }, drop] = useDrop(
    () => ({
      accept: ItemTypes.EVENT,
      drop: (item: { event: IEvent }) => {
        const droppedEvent = item.event;

        const eventStartDate = parseISO(droppedEvent.startDate);

        const newStartDate = new Date(cell.date);
        newStartDate.setHours(
          eventStartDate.getHours(),
          eventStartDate.getMinutes(),
          eventStartDate.getSeconds(),
          eventStartDate.getMilliseconds()
        );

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
    [cell.date, updateAgendamento]
  );

  return (
    <div
      ref={drop as unknown as React.RefObject<HTMLDivElement>}
      className={cn(isOver && canDrop && 'bg-accent/50')}
    >
      {children}
    </div>
  );
}
