import type { Metadata } from 'next';

import '../../app/style_admin.css';
import { AdminAuthProvider } from '@/app/_providers/adminAuthProvider';
import { Nunito } from 'next/font/google';

export const metadata: Metadata = {
	title: 'Administração',
	description: 'Painel de Administração',
	icons: {
		icon: '/logo.png',
	},
};
const nunito = Nunito({ subsets: ['latin'] });


export default function AdminLayout({
	children
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="pt-br">
			<body className={`${nunito.className} dark`}>
				<div className='flex-1'>
					<AdminAuthProvider>
						{children}
					</AdminAuthProvider>
				</div>
			</body>
		</html>
	);
}
