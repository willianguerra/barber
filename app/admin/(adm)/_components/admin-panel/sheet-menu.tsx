import Link from 'next/link';
import { FaBars } from 'react-icons/fa';

import { Button } from '@/app/_components/ui/button';
import { Menu } from './menu';
import {
	Sheet,
	SheetHeader,
	SheetContent,
	SheetTrigger,
} from '@/app/_components/ui/sheet';
import Image from 'next/image';
import { useTheme } from 'next-themes';

export function SheetMenu() {
	const theme = useTheme();
	return (
		<Sheet>
			<SheetTrigger className="lg:hidden" asChild>
				<Button className="h-8" variant="outline" size="icon">
					<FaBars size={20} />
				</Button>
			</SheetTrigger>
			<SheetContent className="sm:w-72 px-3 h-full flex flex-col" side="left">
				<SheetHeader>
					<Button
						className="flex justify-center items-center pb-2 pt-1"
						variant="link"
						asChild
					>
						<Link href="/" className="flex items-center gap-2">
							<Image alt="logo" width={150} height={70} src={theme.theme == 'dark' ? '/logo-white.png' : '/logo.png'} />
						</Link>
					</Button>
				</SheetHeader>
				<Menu isOpen />
			</SheetContent>
		</Sheet>
	);
}
