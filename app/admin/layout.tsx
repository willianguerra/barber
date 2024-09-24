import type { Metadata } from 'next';

import { AuthProvider } from '../contexts/AuthContexts';

import '../../app/style_admin.css';
export const metadata: Metadata = {
	title: 'Administração',
	description: 'Painel de Administração',
	icons: {
		icon: '/logo-simplificada.png',
	},
};

export default function DemoLayout({
	children
}: {
	children: React.ReactNode;
}) {
	return (
		<AuthProvider>
			{children}
		</AuthProvider>
	);
}
