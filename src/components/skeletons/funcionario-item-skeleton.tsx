import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export const FuncionarioItemSkeleton = () => {
  return (
    <>
      <Card className='group w-full rounded-xl p-1'>
        <CardContent className='p-0'>
          <Skeleton className='h-40 w-full rounded-2xl' />

          <div className='flex h-36 flex-3 flex-col items-stretch justify-between gap-1 p-2'>
            <div className='space-y-2'>
              <Skeleton className='h-6 w-2/4' />
              <Skeleton className='h-4 w-3/4' />
            </div>

            <Skeleton className='mt-3 h-8 w-full' />
          </div>
        </CardContent>
      </Card>
    </>
  );
};
