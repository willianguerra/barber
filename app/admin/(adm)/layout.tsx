import type { Metadata } from 'next';

import '@/app/style_admin.css';
import AdminPanelLayout from './_components/admin-panel/admin-panel-layout';

export const metadata: Metadata = {
	title: 'Administração',
	description: 'Painel de Administração',
	icons: {
		icon: '/logo-simplificada.png',
	},
};

export default function AdminLayout({
	children
}: {
  children: React.ReactNode;
}) {
	return (
		<AdminPanelLayout>{children}</AdminPanelLayout>
	);
}
