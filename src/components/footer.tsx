import Link from 'next/link';

export const Footer = () => {
  return (
    <footer className='bg-secondary flex w-full items-center px-5 py-6'>
      <p className='text-sm text-gray-400'>
        © 2024 Copyright{' '}
        <Link href={'https://www.stacksystem.com.br/'}>
          Empresa TesteSystem
        </Link>{' '}
      </p>
    </footer>
  );
};
