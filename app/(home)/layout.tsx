import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';

import '../globals.css';

import { Header } from '../_components/header';
import { Footer } from '../_components/footer';
import AuthProvider from '../_providers/auth';
import { ThemeProvider } from '../providers/theme-provider';
import { ToastContainer } from 'react-toastify';

const nunito = Nunito({ subsets: ['latin'] });

export const metadata: Metadata = {
	icons: {
		shortcut: { url: '/favicon.svg' },
	},
	title: {
		template: 'stack barber',
		default: 'stack barber',
	},
	description: 'Catálogos de barbearias em sua mão',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="pt-br">
			<body className={`${nunito.className} dark`}>
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					<ToastContainer theme='dark' />
					<AuthProvider>
						<Header />
						<div className='flex-1'>
							{children}
						</div>
						<Footer />
					</AuthProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
