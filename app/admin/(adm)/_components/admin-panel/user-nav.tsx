'use client';

import {  FaSignOutAlt, FaUser } from 'react-icons/fa';

import { Button } from '@/app/_components/ui/button';
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from '@/app/_components/ui/avatar';
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
	TooltipProvider,
} from '@/app/_components/ui/tooltip';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/app/_components/ui/dropdown-menu';
import { useContext } from 'react';
import { AuthContext } from '@/app/_providers/adminAuthProvider';
import { useRouter } from 'next/navigation';

export function UserNav() {
	const { logOut } = useContext(AuthContext);
	const router = useRouter();
	async function handleLogout() {
		await logOut();
		router.push('/login');
	}
	return (
		<DropdownMenu>
			<TooltipProvider disableHoverableContent>
				<Tooltip delayDuration={100}>
					<TooltipTrigger asChild>
						<DropdownMenuTrigger asChild>
							<Button
								variant="outline"
								className="relative h-8 w-8 rounded-full"
							>
								<Avatar className="h-8 w-8">
									<AvatarImage src="#" alt="Avatar" />
									<AvatarFallback className="bg-transparent">
										<FaUser />
									</AvatarFallback>
								</Avatar>
							</Button>
						</DropdownMenuTrigger>
					</TooltipTrigger>
					<TooltipContent side="bottom">Usuário</TooltipContent>
				</Tooltip>
			</TooltipProvider>

			<DropdownMenuContent className="w-56" align="end" forceMount>
				{/* <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">John Doe</p>
            <p className="text-xs leading-none text-muted-foreground">
              johndoe@example.com
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuSeparator /> */}
				<DropdownMenuItem className="hover:cursor-pointer" onClick={handleLogout}>
					<FaSignOutAlt className="w-4 h-4 mr-3 text-muted-foreground" />
          Sair
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
