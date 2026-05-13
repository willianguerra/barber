import { auth } from '@/lib/auth';
import { USER_ROLES } from '@/lib/roles';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const session = await auth();

  if (!session?.user || session.user.role !== USER_ROLES.ADMIN) {
    return redirect('/');
  }

  redirect('/admin/dashboard/overview');
}
