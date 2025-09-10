import { NextRequest, NextResponse } from 'next/server';
import { auth } from './lib/auth';

export async function middleware(req: NextRequest) {
  const session = await auth();
  console.log('middleware', session);

  if (!session?.user || session.user.role !== 'admin') {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

// Aplica o middleware apenas para as rotas do dashboard
export const config = {
  matcher: '/admin/dashboard/:path*'
};
