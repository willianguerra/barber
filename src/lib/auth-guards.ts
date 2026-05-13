import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { USER_ROLES } from '@/lib/roles';

export async function requireSession() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
  }

  return session;
}

export async function requireAdminSession() {
  const session = await requireSession();

  if (session?.user.role !== USER_ROLES.ADMIN) {
    return null;
  }

  return session;
}

export function isAdminSession(
  session: Awaited<ReturnType<typeof requireSession>>
) {
  return session?.user.role === USER_ROLES.ADMIN;
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: 'Nao autenticado.' }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
}
