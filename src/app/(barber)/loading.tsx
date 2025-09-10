import { Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <div className='bg-background h-full w-full'>
      <div className='flex h-full items-center justify-center px-5 text-center lg:px-32 lg:py-16'>
        <Loader2 className='mr-2 h-6 w-6 animate-spin' />
        <h1 className='text-lg md:text-xl lg:text-2xl'>
          Carregando Conteúdo...
        </h1>
      </div>
    </div>
  );
}
