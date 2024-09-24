interface PageTitleProps {
  title: string
}

export function PageTitle({ title }: PageTitleProps) {
	return (
		<p className="font-medium text-3xl mb-2 text-foreground">
			{title}
		</p>
	);
}