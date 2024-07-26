'use client';
import { FaUser } from 'react-icons/fa';

import { Button } from '@/app/_components/ui/button';

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from '@/app/_components/ui/dropdown-menu';
import { MobileMenu } from './MobileMenu';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export function Navbar() {

	const router = useRouter();

	async function logOut() {

	}

	async function handleLogOut() {
		await logOut();

		router.push('/admin/login');
	}

	return (
		<nav className="fixed top-0 z-50 w-full text-card-foreground shadow-md bg-zinc-900 border-gray-700">
			<div className="px-3 py-3 lg:px-5 lg:pl-3">
				<div className="flex items-center justify-between">
					<div className="flex items-center justify-start rtl:justify-end">
						<button data-drawer-target="logo-sidebar" data-drawer-toggle="logo-sidebar" aria-controls="logo-sidebar" type="button" className="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg sm:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:focus:ring-gray-600">
							<span className="sr-only">Open sidebar</span>
						</button>
						<a href="/admin" className="flex items-center justify-center gap-2">
							<Image src="/logo.png" width={30} height={30} alt="Sisplan Logo" />
							<span className="self-center text-xl font-semibold  whitespace-nowrap dark:text-white">Gerenciador SAAS</span>

						</a>
					</div>
					<div className="flex items-center">
						<div className="sm:hidden flex items-center ms-3 ">
							<MobileMenu />
						</div>
						<div className="lg:flex md:flex sm:flex hidden items-center ms-3 ">
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button size={'icon'} variant={'transparent'}>
										<FaUser />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent className="w-56 bg-zinc-900 p-0  rounded-none">
									<Button className="justify-start w-full rounded-none" variant={'ghost'} size={'default'} onClick={() => handleLogOut()}>Sair</Button>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				</div>
			</div>
		</nav>
	);
}