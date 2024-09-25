import { cn } from '@/app/_lib/utils';
import { useStore } from '@/app/hooks/use-store';
import { Menu } from './menu';
import { useSidebarToggle } from '@/app/hooks/use-sidebar-toggle';
import { SidebarToggle } from './sidebar-toggle';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import classNames from 'classnames';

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
				<div
					className={cn(
						'transition-transform ease-in-out duration-300 mb-1 flex gap-2 items-center justify-center whitespace-nowrap',
						sidebar?.isOpen === false ? 'translate-x-1' : 'translate-x-0'
					)}
				>

					{/* <Link href="/admin" className="flex items-center gap-2"> */}
					<Image alt="logo" width={20} height={20} src={theme.theme == 'dark' ? '/logo-white.png' : '/logo.png'} />
					<span className={classNames({ 'hidden': !sidebar?.isOpen })}>
						stack system
					</span>
					{/* </Link> */}
				</div>
				<Menu isOpen={sidebar?.isOpen} />
			</div>
		</aside>
	);
}
