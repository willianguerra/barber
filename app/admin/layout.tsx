
import type { Metadata } from 'next';
import { Sidebar } from './(_components)/Sidebar';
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
				{/* <AuthProvider>
					<Header />
					<div className='flex-1'>
						{children}
					</div>
					<Footer />
				</AuthProvider> */}
				<main className="">
					<Sidebar />
					<div className="p-4 sm:ml-64 mt-16">
						<div className="px-4 py-1 min-h-[calc(100vh - 60px)]">
							{children}
						</div>
					</div>
				</main>
			</body>
		</html>
	);
}
