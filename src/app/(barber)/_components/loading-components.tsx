'use client';

import { FuncionarioItemSkeleton } from '@/components/skeletons/funcionario-item-skeleton';
import { useEffect, useState } from 'react';

export const LoadingFuncionarioItem = ({
  children
}: {
  children: React.ReactNode;
}) => {
  const [isLoaded, setIsLoaded] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setIsLoaded(false);
    }, 2000);
  });

  return <>{isLoaded ? <FuncionarioItemSkeleton /> : children}</>;
};
