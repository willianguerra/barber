'use client';

import {
  createContext,
  useContext,
  useState,
  useMemo,
  type Dispatch,
  type SetStateAction
} from 'react';

import useSWR from 'swr';

import type { IEvent, IUser } from '@/calendar/interfaces';
import type {
  TBadgeVariant,
  TVisibleHours,
  TWorkingHours
} from '@/calendar/types';
import type {
  FuncionarioClientData,
  ServicoClientData
} from '@/types/client-models';

interface ICalendarContext {
  selectedDate: Date;
  setSelectedDate: (date: Date | undefined) => void;
  selectedUserId: IUser['id'] | 'all';
  setSelectedUserId: (userId: IUser['id'] | 'all') => void;
  badgeVariant: TBadgeVariant;
  setBadgeVariant: (variant: TBadgeVariant) => void;
  users: IUser[];
  isLoadingUsers: boolean;
  funcionarios: FuncionarioClientData[];
  isLoadingFuncionarios: boolean;
  servicos: ServicoClientData[];
  isLoadingServicos: boolean;
  workingHours: TWorkingHours;
  setWorkingHours: Dispatch<SetStateAction<TWorkingHours>>;
  visibleHours: TVisibleHours;
  setVisibleHours: Dispatch<SetStateAction<TVisibleHours>>;
  events: IEvent[];
  isLoadingEvents: boolean;
}

const CalendarContext = createContext({} as ICalendarContext);

const WORKING_HOURS: TWorkingHours = {
  0: { from: 0, to: 0 },
  1: { from: 8, to: 17 },
  2: { from: 8, to: 17 },
  3: { from: 8, to: 17 },
  4: { from: 8, to: 17 },
  5: { from: 8, to: 17 },
  6: { from: 8, to: 12 }
};

const VISIBLE_HOURS: TVisibleHours = { from: 7, to: 18 };

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function CalendarProvider({ children }: { children: React.ReactNode }) {
  const [badgeVariant, setBadgeVariant] = useState<TBadgeVariant>('colored');
  const [visibleHours, setVisibleHours] =
    useState<TVisibleHours>(VISIBLE_HOURS);
  const [workingHours, setWorkingHours] =
    useState<TWorkingHours>(WORKING_HOURS);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedUserId, setSelectedUserId] = useState<IUser['id'] | 'all'>(
    'all'
  );

  const { data: events = [], isLoading: isLoadingEvents } = useSWR<IEvent[]>(
    '/api/agendamentos',
    fetcher
  );

  const { data: users = [], isLoading: isLoadingUsers } = useSWR<IUser[]>(
    '/api/usuarios',
    fetcher
  );

  const { data: funcionarios = [], isLoading: isLoadingFuncionarios } = useSWR<
    FuncionarioClientData[]
  >('/api/funcionarios', fetcher);

  const { data: servicos = [], isLoading: isLoadingServicos } = useSWR<
    ServicoClientData[]
  >('/api/servicos', fetcher);

  const handleSelectDate = (date: Date | undefined) => {
    if (date) setSelectedDate(date);
  };

  const value = useMemo(
    () => ({
      selectedDate,
      setSelectedDate: handleSelectDate,
      selectedUserId,
      setSelectedUserId,
      badgeVariant,
      setBadgeVariant,
      users,
      isLoadingUsers,
      funcionarios,
      isLoadingFuncionarios,
      servicos,
      isLoadingServicos,
      visibleHours,
      setVisibleHours,
      workingHours,
      setWorkingHours,
      events,
      isLoadingEvents
    }),
    [
      selectedDate,
      selectedUserId,
      badgeVariant,
      users,
      isLoadingUsers,
      funcionarios,
      isLoadingFuncionarios,
      servicos,
      isLoadingServicos,
      visibleHours,
      workingHours,
      events,
      isLoadingEvents
    ]
  );

  return (
    <CalendarContext.Provider value={value}>
      {children}
    </CalendarContext.Provider>
  );
}

export function useCalendar(): ICalendarContext {
  const context = useContext(CalendarContext);
  if (!context) {
    throw new Error('useCalendar must be used within a CalendarProvider.');
  }
  return context;
}
