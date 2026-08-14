import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type Props = {
  titulo: string;
  valor: string;
  detalhe?: string;
  icone: LucideIcon;
  /** Realce discreto para métricas que pedem atenção (faltas, pendências). */
  tom?: 'padrao' | 'atencao';
};

export function MetricCard({
  titulo,
  valor,
  detalhe,
  icone: Icone,
  tom = 'padrao'
}: Props) {
  return (
    <Card>
      <CardContent className='flex items-start justify-between gap-3 p-5'>
        <div className='min-w-0 space-y-1'>
          <p className='text-muted-foreground truncate text-sm font-medium'>
            {titulo}
          </p>
          <p className='truncate text-2xl font-bold tracking-tight'>{valor}</p>
          {detalhe && (
            <p className='text-muted-foreground truncate text-xs'>{detalhe}</p>
          )}
        </div>

        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            tom === 'atencao'
              ? 'bg-destructive/10 text-destructive'
              : 'bg-primary/10 text-primary'
          )}
        >
          <Icone className='size-4' aria-hidden />
        </div>
      </CardContent>
    </Card>
  );
}

export function MetricCardSkeleton() {
  return (
    <Card>
      <CardContent className='flex items-start justify-between gap-3 p-5'>
        <div className='w-full space-y-2'>
          <Skeleton className='h-4 w-24' />
          <Skeleton className='h-7 w-32' />
          <Skeleton className='h-3 w-20' />
        </div>
        <Skeleton className='size-9 rounded-lg' />
      </CardContent>
    </Card>
  );
}
