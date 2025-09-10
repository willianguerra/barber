'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { DayPickerSingleProps } from 'react-day-picker';

export function DatePicker({
  selected,
  onSelect,
  locale,
  fromDate
}: DayPickerSingleProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          data-empty={!selected}
          className='data-[empty=true]:text-muted-foreground w-[280px] justify-start text-left font-normal'
        >
          <CalendarIcon />
          {selected ? format(selected, 'PPP') : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0'>
        <Calendar
          locale={locale}
          fromDate={fromDate}
          mode='single'
          selected={selected}
          onSelect={onSelect}
        />
      </PopoverContent>
    </Popover>
  );
}
