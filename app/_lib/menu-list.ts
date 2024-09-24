
import {
	FaBookmark,
	FaTable
} from 'react-icons/fa';
import { IconType } from 'react-icons/lib';

type Submenu = {
  href: string;
  label: string;
  active: boolean;
};

type Menu = {
  href: string;
  label: string;
  active: boolean;
  icon: IconType
  submenus: Submenu[];
};

type Group = {
  groupLabel: string;
  menus: Menu[];
};

export function getMenuList(pathname: string): Group[] {
	return [
		{
			groupLabel: '',
			menus: [
				{
					href: '/admin/',
					label: 'Início',
					active: pathname.includes('iniciooo/'),
					icon: FaTable,
					submenus: []
				}
			]
		},
		{
			groupLabel: 'Cadastros',
			menus: [
				{
					href: '/admin/funcionarios',
					label: 'Funcionários',
					active: pathname.includes('/admin/funcionarios'),
					icon: FaBookmark,
					submenus: []
				}, {
					href: '/admin/feedback',
					label: 'Avaliações Clientes',
					active: pathname.includes('/admin/feedback'),
					icon: FaBookmark,
					submenus: []
				},
				{
					href: '',
					label: 'Layout',
					active: pathname.includes('/admin/layouyts'),
					icon: FaTable,
					submenus: [
						{
							href: '/admin/layout/principal',
							label: 'Principal',
							active: pathname === '/admin/layout/principal'
						},
						{
							href: '/admin/layout/servicos',
							label: 'Serviços',
							active: pathname === '/admin/layout/servicos'
						},
						{
							href: '/admin/layout/social',
							label: 'Social',
							active: pathname === '/admin/layout/social'
						},

					]
				}
			]
		},
		// {
		//   groupLabel: "Settings",
		//   menus: [
		//     {
		//       href: "/users",
		//       label: "Users",
		//       active: pathname.includes("/users"),
		//       icon: FaUsers,
		//       submenus: []
		//     },
		//     {
		//       href: "/account",
		//       label: "Account",
		//       active: pathname.includes("/account"),
		//       icon: FaCog,
		//       submenus: []
		//     }
		//   ]
		// }
	];
}
