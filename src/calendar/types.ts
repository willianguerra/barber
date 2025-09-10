export type TCalendarView = 'day' | 'week' | 'month' | 'year' | 'agenda';
export type TEventColor =
  | 'blue'
  | 'yellow'
  | 'red'
  | 'green'
  | 'purple'
  | 'pink'
  | 'gray'
  | 'orange'
  | 'teal'
  | 'indigo'
  | 'rose';

export type TBadgeVariant = 'dot' | 'colored' | 'mixed';
export type TWorkingHours = { [key: number]: { from: number; to: number } };
export type TVisibleHours = { from: number; to: number };

export const allowedColors = [
  'blue',
  'yellow',
  'red',
  'green',
  'purple',
  'pink',
  'gray',
  'orange',
  'teal',
  'indigo',
  'rose'
] as const;

export const tailwindColors: Record<string, string> = {
  blue: '#2563EB',
  yellow: '#CA8A04',
  red: '#DC2626',
  green: '#16A34A',
  purple: '#7C3AED',
  pink: '#DB2777',
  gray: '#4B5563',
  orange: '#EA580C',
  teal: '#0D9488',
  indigo: '#4F46E5',
  rose: '#E11D48'
};
