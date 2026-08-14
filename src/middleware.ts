import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

import { isPapelAdministrativo, papelTem } from './lib/roles';

/**
 * Primeira barreira do painel. É só uma barreira de navegação: cada rota e
 * server action revalida a permissão no servidor, porque o middleware não
 * conhece o recurso que está sendo acessado.
 */
export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET
  });

  if (!isPapelAdministrativo(token?.role)) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // Configurações são exclusivas de quem administra o sistema.
  if (
    req.nextUrl.pathname.startsWith('/admin/dashboard/configuracoes') &&
    !papelTem(token?.role, 'configuracao.gerenciar')
  ) {
    return NextResponse.redirect(new URL('/admin/dashboard/overview', req.url));
  }

  if (
    req.nextUrl.pathname.startsWith('/admin/dashboard/financeiro') &&
    !papelTem(token?.role, 'financeiro.ver')
  ) {
    return NextResponse.redirect(new URL('/admin/dashboard/overview', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/admin/dashboard/:path*'
};
