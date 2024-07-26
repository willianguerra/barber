import { FaCut, FaHome } from 'react-icons/fa';

export type MenuProps = {
  title: string,
  icon: JSX.Element,
  dropdown: boolean,
  href?: string,
  children?: MenuProps[]
}

export const menuItens = [
	{
		title: 'Início',
		icon: <FaHome />,
		href: '/admin',
		dropdown: false,
	},
	{
		title: 'Serviços',
		icon: <FaCut />,
		dropdown: false,
		href: '/admin/servicos',
	}
] as MenuProps[];