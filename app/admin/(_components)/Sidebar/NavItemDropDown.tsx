import {
	Menubar,
	MenubarContent,
	MenubarMenu,
	MenubarTrigger,
} from '@/app/_components/ui/menubar';
import { MenuProps } from './menu';
import { NavItem } from './NavItem';

export function NavItemDropDown({ icon, title, children }: MenuProps) {
	return (
		<Menubar>
			<MenubarMenu>
				<MenubarTrigger className="w-full h-[40px] font-medium text-base p-2 flex gap-3 ">
					{icon} {title}
				</MenubarTrigger>
				<MenubarContent className="w-[238px]  rounded-lg text-white hover:bg-gray-100 bg-zinc-900">
					{children && children.map((chil, i) => {
						if (chil.dropdown) {
							// eslint-disable-next-line react/no-children-prop
							return (<NavItemDropDown key={i} dropdown={chil.dropdown} icon={chil.icon} title={chil.title} children={chil.children} />);
						} else {
							return (
								<NavItem icon={chil.icon} title={chil.title} href={chil.href}  key={i} />
							);
						}
					})}
				</MenubarContent>
			</MenubarMenu>
		</Menubar>
	);
}