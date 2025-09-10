import type { TEventColor } from '@/calendar/types';

export interface IUser {
  id: string;
  name: string;
  picturePath: string | null;
}

export interface IFuncionario {
  id: string;
  nome: string;
}

export interface IServico {
  id: string;
  nome: string;
}

export interface IEvent {
  id: string;
  title: string;
  startDate: string; // ISO string
  endDate: string; // ISO string
  color: TEventColor; // Ex: 'blue', 'red', etc
  usuario: {
    nome: string;
    id: string;
  };
  funcionario: {
    nome: string;
    id: string;
  };
  servico: {
    nome: string;
    color: string;
    duracao: number;
    id: string;
  };
}
export interface ICalendarCell {
  day: number;
  currentMonth: boolean;
  date: Date;
}
