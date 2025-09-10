'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import { isSameDay, parseISO } from 'date-fns';

import { useCalendar } from '@/calendar/contexts/calendar-context';

import { DndProviderWrapper } from '@/calendar/components/dnd/dnd-provider';
import { CalendarHeader } from '@/calendar/components/header/calendar-header';
import { CalendarYearView } from '@/calendar/components/year-view/calendar-year-view';
import { CalendarMonthView } from '@/calendar/components/month-view/calendar-month-view';
import { CalendarAgendaView } from '@/calendar/components/agenda-view/calendar-agenda-view';
import { CalendarDayView } from '@/calendar/components/week-and-day-view/calendar-day-view';
import { CalendarWeekView } from '@/calendar/components/week-and-day-view/calendar-week-view';

import type { TCalendarView } from '@/calendar/types';
import type { IEvent } from '@/calendar/interfaces';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface IProps {
  view: TCalendarView;
}

export function ClientContainer({ view }: IProps) {
  const { selectedDate, selectedUserId } = useCalendar();

  // 🔄 SWR para buscar eventos do banco
  const { data: events = [], isLoading } = useSWR<IEvent[]>(
    '/api/agendamentos',
    fetcher
  );

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const eventStartDate = parseISO(event.startDate);
      const eventEndDate = parseISO(event.endDate);

      const userMatch =
        selectedUserId === 'all' || event.usuario?.id === selectedUserId;

      if (!userMatch) return false;

      if (view === 'year') {
        const yearStart = new Date(selectedDate.getFullYear(), 0, 1);
        const yearEnd = new Date(
          selectedDate.getFullYear(),
          11,
          31,
          23,
          59,
          59,
          999
        );
        return eventStartDate <= yearEnd && eventEndDate >= yearStart;
      }

      if (view === 'month' || view === 'agenda') {
        const monthStart = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          1
        );
        const monthEnd = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth() + 1,
          0,
          23,
          59,
          59,
          999
        );
        return eventStartDate <= monthEnd && eventEndDate >= monthStart;
      }

      if (view === 'week') {
        const dayOfWeek = selectedDate.getDay();
        const weekStart = new Date(selectedDate);
        weekStart.setDate(selectedDate.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        return eventStartDate <= weekEnd && eventEndDate >= weekStart;
      }

      if (view === 'day') {
        const dayStart = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          0,
          0,
          0
        );
        const dayEnd = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          23,
          59,
          59
        );
        return eventStartDate <= dayEnd && eventEndDate >= dayStart;
      }

      return false;
    });
  }, [selectedDate, selectedUserId, events, view]);

  const singleDayEvents = filteredEvents.filter((event) => {
    const startDate = parseISO(event.startDate);
    const endDate = parseISO(event.endDate);
    return isSameDay(startDate, endDate);
  });

  const multiDayEvents = filteredEvents.filter((event) => {
    const startDate = parseISO(event.startDate);
    const endDate = parseISO(event.endDate);
    return !isSameDay(startDate, endDate);
  });

  const eventStartDates = useMemo(() => {
    return filteredEvents.map((event) => ({
      ...event,
      endDate: event.startDate
    }));
  }, [filteredEvents]);

  if (isLoading) return <div className='p-4'>Carregando agendamentos...</div>;

  return (
    <div className='overflow-hidden rounded-xl border'>
      <CalendarHeader view={view} events={filteredEvents} />

      <DndProviderWrapper>
        {view === 'day' && (
          <CalendarDayView
            singleDayEvents={singleDayEvents}
            multiDayEvents={multiDayEvents}
          />
        )}
        {view === 'month' && (
          <CalendarMonthView
            singleDayEvents={singleDayEvents}
            multiDayEvents={multiDayEvents}
          />
        )}
        {view === 'week' && (
          <CalendarWeekView
            singleDayEvents={singleDayEvents}
            multiDayEvents={multiDayEvents}
          />
        )}
        {view === 'year' && <CalendarYearView allEvents={eventStartDates} />}
        {view === 'agenda' && (
          <CalendarAgendaView
            singleDayEvents={singleDayEvents}
            multiDayEvents={multiDayEvents}
          />
        )}
      </DndProviderWrapper>
    </div>
  );
}
