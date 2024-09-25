'use client';
import { Footer } from './footer';
import { Sidebar } from './sidebar';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import LoadingOverlayWrapper from 'react-loading-overlay-ts';
import { ClipLoader } from 'react-spinners';
import { useSidebarToggle } from '@/app/hooks/use-sidebar-toggle';
import { cn } from '@/app/_lib/utils';
import { useStore } from '@/app/hooks/use-store';

export default function AdminPanelLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const sidebar = useStore(useSidebarToggle, (state: any) => state);
	const [loading, setLoading] = useState(true);
	const router = useRouter();

	useEffect(() => {
		const storedUser = typeof window !== 'undefined' ? localStorage.getItem('AUTH_STACK_BARBER') : null;

		if (!storedUser) {
			router.push('/admin/login');
			return;
		}

		try {
			const auth = JSON.parse(storedUser);
			if (!auth) {
				router.push('/admin/login');
				return;
			}
		} catch (error) {
			// Se houver erro ao parsear o localStorage
			router.push('/admin/login');
			return;
		}

		setLoading(false);
	}, [router]);

	if (loading) {
		return (
			<div className="w-screen h-screen flex items-center justify-center">
				<LoadingOverlayWrapper
					active={true}
					spinner={<ClipLoader size={50} color="blue" />}
				/>
			</div>
		);
	}

	return (
		<>
			<Sidebar />
			<main
				className={cn(
					'min-h-[calc(100vh_-_56px)] bg-zinc-50 dark:bg-zinc-900 transition-[margin-left] ease-in-out duration-300',
					sidebar?.isOpen === false ? 'lg:ml-[90px]' : 'lg:ml-72',
				)}
			>
				{children}
			</main>
			<footer
				className={cn(
					'transition-[margin-left] ease-in-out duration-300',
					sidebar?.isOpen === false ? 'lg:ml-[90px]' : 'lg:ml-72',
				)}
			>
				<Footer />
			</footer>
		</>
	);
}
