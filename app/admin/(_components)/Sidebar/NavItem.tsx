type NavItemProps = {
	icon: JSX.Element;
	title: string;
	href?: string;
}

export function NavItem({ icon, href, title }: NavItemProps) {
	return (
		<a href={href} className="select-none flex gap-3 items-center p-2  rounded-lg text-white  hover:bg-zinc-800 group text-base font-medium">
			{icon}
			<span>{title}</span>
		</a>

	);
}