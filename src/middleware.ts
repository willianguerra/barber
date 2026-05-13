import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { USER_ROLES } from './lib/roles';

export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET
  });

  if (token?.role !== USER_ROLES.ADMIN) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

// Aplica o middleware apenas para as rotas do dashboard
export const config = {
  matcher: '/admin/dashboard/:path*'
};
