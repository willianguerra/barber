import { Card, CardContent, CardHeader } from '@/app/_components/ui/card';
import { ContentLayout } from './_components/admin-panel/content-layout';
import { PageTitle } from './_components/PageTitle';

export default function Admin() {
	return (
		<ContentLayout title="Serviços">
			<div className="flex items-center gap-4">
				<PageTitle title={'Serviços'} />
			</div>
			<Card>
				<CardHeader>
				</CardHeader>
				<CardContent>
					<div>
						Admin
					</div>
				</CardContent>
			</Card>
		</ContentLayout>

	);
}