import { NextResponse } from 'next/server';

import prisma from '@/lib/prisma';
import { criptografiaDisponivel, gerarToken } from '@/lib/crypto';
import { requireSession, sessaoTem } from '@/lib/auth-guards';
import {
  ESCOPOS_CALENDAR,
  obterCredenciaisGoogleCalendar
} from '@/lib/google/config';
import { logger } from '@/lib/logger';
import {
  COOKIE_OAUTH_GOOGLE,
  destinoIntegracoes,
  MAX_IDADE_STATE_SEGUNDOS
} from '@/lib/google/oauth';

/**
 * Início do consentimento do Google Agenda.
 *
 * Este é o *segundo* consentimento do sistema, separado do login social: entrar
 * com a conta Google não autoriza o calendário, e quem só marca corte nunca
 * deveria ver um pedido de acesso à agenda pessoal.
 *
 * O `state` é um valor aleatório guardado em cookie httpOnly junto do
 * profissional escolhido. Sem ele, um terceiro conseguiria induzir o navegador
 * de um admin a completar o fluxo e conectar a agenda **do atacante** ao
 * profissional (CSRF de autorização).
 */

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  const { searchParams } = new URL(req.url);
  const funcionarioId = searchParams.get('funcionarioId');

  if (!funcionarioId) {
    return NextResponse.redirect(
      destinoIntegracoes(req, 'erro', 'sem_funcionario')
    );
  }

  const credenciais = obterCredenciaisGoogleCalendar();

  if (!credenciais) {
    return NextResponse.redirect(
      destinoIntegracoes(req, 'erro', 'sem_credenciais')
    );
  }

  if (!criptografiaDisponivel()) {
    return NextResponse.redirect(
      destinoIntegracoes(req, 'erro', 'sem_criptografia')
    );
  }

  const funcionario = await prisma.funcionario.findUnique({
    where: { id: funcionarioId },
    select: { id: true, ativo: true, usuarioId: true }
  });

  if (!funcionario?.ativo) {
    return NextResponse.redirect(
      destinoIntegracoes(req, 'erro', 'funcionario_invalido')
    );
  }

  // Quem gerencia configurações conecta a agenda de qualquer profissional; o
  // profissional conecta a própria. Ninguém conecta a de outra pessoa.
  const ehGestor = sessaoTem(session, 'configuracao.gerenciar');
  const ehProprio = funcionario.usuarioId === session.user.id;

  if (!ehGestor && !ehProprio) {
    logger.warn('Tentativa de conectar agenda de outro profissional', {
      userId: session.user.id,
      funcionarioId
    });

    return NextResponse.redirect(
      destinoIntegracoes(req, 'erro', 'nao_autorizado')
    );
  }

  const state = gerarToken(24);

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', credenciais.clientId);
  url.searchParams.set('redirect_uri', credenciais.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', ESCOPOS_CALENDAR.join(' '));
  // `offline` + `consent` garantem o refresh token também na reconexão — sem
  // ele a integração pararia de funcionar assim que o access token expirasse.
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('state', state);

  const resposta = NextResponse.redirect(url);

  // Gravado na própria resposta (e não via `cookies()`) para não depender de o
  // Next costurar o cookie em um redirect construído à parte.
  resposta.cookies.set({
    name: COOKIE_OAUTH_GOOGLE,
    value: `${state}:${funcionario.id}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/integracoes/google-calendar',
    maxAge: MAX_IDADE_STATE_SEGUNDOS
  });

  return resposta;
}
