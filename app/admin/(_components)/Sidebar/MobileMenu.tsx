import { FaBars } from 'react-icons/fa6';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/app/_components/ui/sheet';
import { menuItens } from './menu';
// import { NavItemDropDown } from './NavItemDropDown';
import { NavItem } from './NavItem';
import { Button } from '@/app/_components/ui/button';

export const MobileMenu = () => {

	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button variant={'link'} size={'icon'} className='size-8'>
					<FaBars size={16} />
				</Button>
			</SheetTrigger>

			<SheetContent className='dark:text-white bg-white border-r rtl:border-r-0 rtl:border-l dark:bg-zinc-900 dark:border-gray-700' side={'left'}>
				<SheetHeader className='p-5 text-left border-b border-secondary'>
					<SheetTitle className='dark:text-white'>
						Menu
					</SheetTitle>
				</SheetHeader>


				<div className='py-4 overflow-x-auto'>
					{menuItens && menuItens.map((menu, i) => {
						// if (menu.dropdown) {
						// 	return (<NavItemDropDown key={i} dropdown={menu.dropdown} icon={menu.icon} title={menu.title} children={menu.children} />);
						// } else {
						return (
							<NavItem icon={menu.icon} title={menu.title} href={menu.href} key={i} />
						);
						// }
					})}
				</div>
			</SheetContent>
		</Sheet>
	);
};