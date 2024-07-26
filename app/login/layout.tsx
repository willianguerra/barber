
import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
// import AuthLayout from './(_components)/AuthLayout';

import '../globals.css';

export const metadata: Metadata = {
	title: 'Admin | Gerenciador SAAS',
	description: 'Gerenciador SAAS',
};


const nunito = Nunito({ subsets: ['latin'] });
export default function RootLayout({
	children,
}: Readonly<{
  children: React.ReactNode;
}>) {
	return (
		<html lang="pt-br">
			<body className={`${nunito.className} dark`}>
				<div className="max-h-screen">
					{children}
				</div>
			</body>
		</html>
	);
}
