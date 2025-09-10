import { Button } from './ui/button';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

export const BackToPage = () => {
  return (
    <Link href='/' passHref>
      <Button
        variant={'secondary'}
        size={'icon'}
        className='hover:bg-primary size-8'
      >
        <ChevronLeft size={16} />
      </Button>
    </Link>
  );
};
