import Link from 'next/link';

import { cn } from '@/app/_lib/utils';
import { useStore } from '@/app/hooks/use-store';
import { Button } from '@/app/_components/ui/button';
import { Menu } from './menu';
import { useSidebarToggle } from '@/app/hooks/use-sidebar-toggle';
import { SidebarToggle } from './sidebar-toggle';
import Image from 'next/image';
import { useTheme } from 'next-themes';

export function Sidebar() {
	const sidebar = useStore(useSidebarToggle, (state) => state);
	const theme = useTheme();

	if (!sidebar) return null;

	return (
		<aside
			className={cn(
				'fixed top-0 left-0 z-20 h-screen -translate-x-full lg:translate-x-0 transition-[width] ease-in-out duration-300',
				sidebar?.isOpen === false ? 'w-[90px]' : 'w-72'
			)}
		>
			<SidebarToggle isOpen={sidebar?.isOpen} setIsOpen={sidebar?.setIsOpen} />
			<div className="relative h-full flex flex-col px-3 py-4 overflow-y-auto shadow-md dark:shadow-zinc-800">
				<Button
					className={cn(
						'transition-transform ease-in-out duration-300 mb-1',
						sidebar?.isOpen === false ? 'translate-x-1' : 'translate-x-0'
					)}
					variant="link"
					asChild
				>
					<Link href="/" className="flex items-center gap-2">
						<Image alt="logo" width={150} height={70} src={theme.theme == 'dark' ? '/logo-white.png' : '/logo.png'} />
					</Link>
				</Button>
				<Menu isOpen={sidebar?.isOpen} />
			</div>
		</aside>
	);
}
