import React from 'react';
import { Skeleton } from '../ui/skeleton';

export const UserSkeleton = () => {
  return (
    <>
      <Skeleton className='h-7 w-7 rounded-full' />
      <Skeleton className='h-6 w-full' />
    </>
  );
};
