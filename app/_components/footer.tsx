import Link from 'next/link';

export const Footer = () => {
	return (
		<footer className='w-full bg-secondary py-6 px-5 flex items-center mt-[4.5rem]'>
			<p className='text-sm text-gray-400'>© 2024 Copyright <Link href={'https://www.stacksystem.com.br/'}>Empresa TesteSystem</Link> </p>
		</footer>
	);
};
