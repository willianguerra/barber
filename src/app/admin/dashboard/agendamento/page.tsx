import { ClientContainer } from '@/calendar/components/client-container';
import type { TCalendarView } from '@/calendar/types';

export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const mode = await searchParams;

  return (
    <ClientContainer view={!mode.view ? 'day' : (mode.view as TCalendarView)} />
  );
}
