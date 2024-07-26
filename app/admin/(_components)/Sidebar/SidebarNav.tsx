/* eslint-disable react/no-children-prop */
import { NavItem } from './NavItem';
import { NavItemDropDown } from './NavItemDropDown';
import { menuItens } from './menu';

export function SidebarNav() {
	return (
		<aside id="logo-sidebar" className="fixed top-0 left-0 z-40 w-64 h-screen pt-[56px] transition-transform -translate-x-full  border-r  sm:translate-x-0 bg-zinc-900 border-gray-700" aria-label="Sidebar">
			<div className="h-full px-3 pb-4 overflow-y-auto bg-zinc-900 pt-4">
				<ul className="space-y-2 font-medium">
					{menuItens && menuItens.map((menu, i) => {
						if (menu.dropdown) {
							return (<NavItemDropDown key={i} dropdown={menu.dropdown} icon={menu.icon} title={menu.title} children={menu.children} />);
						} else {
							return (
								<NavItem icon={menu.icon} title={menu.title} href={menu.href} key={i} />
							);
						}
					})}
				</ul>
			</div>
		</aside>
	);
}