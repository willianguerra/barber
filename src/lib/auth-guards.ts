import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import {
  isPapelAdministrativo,
  papelTem,
  USER_ROLES,
  type Permissao
} from '@/lib/roles';

export type SessaoAutenticada = NonNullable<Awaited<ReturnType<typeof auth>>>;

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

/**
 * Ponto único de autorização das rotas: devolve a sessão só quando o papel do
 * usuário tem a permissão pedida. Esconder o botão no front não protege nada —
 * toda rota e server action passa por aqui.
 */
export async function requirePermissao(permissao: Permissao) {
  const session = await requireSession();

  if (!session || !papelTem(session.user.role, permissao)) {
    return null;
  }

  return session;
}

/** Sessão de qualquer papel administrativo (admin, recepção, profissional). */
export async function requirePainelSession() {
  const session = await requireSession();

  if (!session || !isPapelAdministrativo(session.user.role)) {
    return null;
  }

  return session;
}

export function isAdminSession(
  session: Awaited<ReturnType<typeof requireSession>>
) {
  return session?.user.role === USER_ROLES.ADMIN;
}

export function sessaoTem(
  session: Awaited<ReturnType<typeof requireSession>>,
  permissao: Permissao
) {
  return papelTem(session?.user.role, permissao);
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: 'Nao autenticado.' }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
}

/** Erro lançado por server actions quando falta permissão. */
export class AcessoNegadoError extends Error {
  constructor(mensagem = 'Você não tem permissão para executar esta ação.') {
    super(mensagem);
    this.name = 'AcessoNegadoError';
  }
}

/**
 * Versão para server actions: em vez de devolver `null`, lança — assim o
 * chamador não consegue esquecer de checar o retorno.
 */
export async function exigirPermissao(permissao: Permissao) {
  const session = await requirePermissao(permissao);

  if (!session) {
    throw new AcessoNegadoError();
  }

  return session;
}
