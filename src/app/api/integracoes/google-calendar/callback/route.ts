import { NextResponse } from 'next/server';

import prisma from '@/lib/prisma';
import { criptografar, tokensIguais } from '@/lib/crypto';
import { requireSession, sessaoTem } from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { obterCredenciaisGoogleCalendar } from '@/lib/google/config';
import {
  COOKIE_OAUTH_GOOGLE,
  destinoIntegracoes,
  emailDoIdToken,
  type MotivoGoogle
} from '@/lib/google/oauth';

/**
 * Retorno do consentimento do Google Agenda.
 *
 * Ordem das checagens: sessão → `state` do cookie → troca do código. O `state`
 * é comparado em tempo constante com o valor guardado no cookie httpOnly; se
 * não bater, o fluxo para antes de qualquer escrita.
 *
 * Os tokens são gravados **criptografados** (AES-256-GCM). Nenhum deles é
 * logado nem devolvido ao navegador.
 */

export const dynamic = 'force-dynamic';

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

function limparCookie(resposta: NextResponse) {
  resposta.cookies.set({
    name: COOKIE_OAUTH_GOOGLE,
    value: '',
    path: '/api/integracoes/google-calendar',
    maxAge: 0
  });

  return resposta;
}

function falhar(req: Request, motivo: MotivoGoogle) {
  return limparCookie(
    NextResponse.redirect(destinoIntegracoes(req, 'erro', motivo))
  );
}

export async function GET(req: Request) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  const { searchParams } = new URL(req.url);

  // O usuário pode ter clicado em "Cancelar" na tela do Google.
  if (searchParams.get('error')) {
    return falhar(req, 'cancelado');
  }

  const codigo = searchParams.get('code');
  const state = searchParams.get('state');

  if (!codigo || !state) {
    return falhar(req, 'resposta_incompleta');
  }

  const cookie = req.headers
    .get('cookie')
    ?.split(';')
    .map((parte) => parte.trim())
    .find((parte) => parte.startsWith(`${COOKIE_OAUTH_GOOGLE}=`))
    ?.slice(COOKIE_OAUTH_GOOGLE.length + 1);

  if (!cookie) {
    return falhar(req, 'state_expirado');
  }

  const separador = cookie.indexOf(':');
  const stateEsperado = cookie.slice(0, separador);
  const funcionarioId = cookie.slice(separador + 1);

  if (separador < 0 || !funcionarioId || !tokensIguais(state, stateEsperado)) {
    logger.warn('State inválido no callback do Google Calendar', {
      integration: 'google-calendar',
      userId: session.user.id
    });

    return falhar(req, 'state_invalido');
  }

  const credenciais = obterCredenciaisGoogleCalendar();

  if (!credenciais) {
    return falhar(req, 'sem_credenciais');
  }

  const funcionario = await prisma.funcionario.findUnique({
    where: { id: funcionarioId },
    select: { id: true, nome: true, ativo: true, usuarioId: true }
  });

  if (!funcionario?.ativo) {
    return falhar(req, 'funcionario_invalido');
  }

  // Mesma regra do início do fluxo: revalidada aqui porque o cookie poderia ter
  // sido criado por uma sessão diferente da que está voltando.
  const autorizado =
    sessaoTem(session, 'configuracao.gerenciar') ||
    funcionario.usuarioId === session.user.id;

  if (!autorizado) {
    return falhar(req, 'nao_autorizado');
  }

  let corpo: {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
  };

  try {
    const resposta = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: codigo,
        client_id: credenciais.clientId,
        client_secret: credenciais.clientSecret,
        redirect_uri: credenciais.redirectUri,
        grant_type: 'authorization_code'
      }),
      cache: 'no-store'
    });

    if (!resposta.ok) {
      logger.error('Google recusou a troca do código de autorização', {
        integration: 'google-calendar',
        funcionarioId,
        status: resposta.status
      });

      return falhar(req, 'troca_recusada');
    }

    corpo = await resposta.json();
  } catch (erro) {
    logger.error('Falha de rede ao trocar o código do Google', {
      integration: 'google-calendar',
      funcionarioId,
      erro
    });

    return falhar(req, 'falha_rede');
  }

  if (!corpo.access_token) {
    return falhar(req, 'sem_access_token');
  }

  const conexaoAtual = await prisma.integracaoGoogleCalendar.findUnique({
    where: { funcionarioId },
    select: { refreshToken: true }
  });

  // Pedimos `prompt=consent`, então o refresh token deve vir sempre. Se ainda
  // assim não vier, preservamos o anterior: descartá-lo deixaria a integração
  // funcionando por uma hora e morrendo em silêncio depois.
  const refreshToken = corpo.refresh_token
    ? criptografar(corpo.refresh_token)
    : conexaoAtual?.refreshToken;

  if (!refreshToken) {
    return falhar(req, 'sem_refresh_token');
  }

  const expiraEm = new Date(Date.now() + (corpo.expires_in ?? 3600) * 1000);
  const googleEmail = emailDoIdToken(corpo.id_token) ?? 'conta Google';

  try {
    await prisma.integracaoGoogleCalendar.upsert({
      where: { funcionarioId },
      create: {
        funcionarioId,
        googleEmail,
        accessToken: criptografar(corpo.access_token),
        refreshToken,
        expiraEm,
        ativo: true
      },
      update: {
        googleEmail,
        accessToken: criptografar(corpo.access_token),
        refreshToken,
        expiraEm,
        ativo: true,
        ultimoErro: null
      }
    });
  } catch (erro) {
    logger.error('Falha ao gravar a conexão do Google Calendar', {
      integration: 'google-calendar',
      funcionarioId,
      erro
    });

    return falhar(req, 'falha_gravacao');
  }

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'integracao.conectada',
    entidade: 'IntegracaoGoogleCalendar',
    entidadeId: funcionarioId,
    detalhes: { provedor: 'google-calendar', conta: googleEmail }
  });

  logger.info('Agenda do Google conectada', {
    integration: 'google-calendar',
    funcionarioId
  });

  return limparCookie(
    NextResponse.redirect(destinoIntegracoes(req, 'conectado'))
  );
}
