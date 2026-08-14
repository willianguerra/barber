import type { IntegracaoGoogleCalendar } from '@prisma/client';

import prisma from '@/lib/prisma';
import { criptografar, descriptografar } from '@/lib/crypto';
import { logger } from '@/lib/logger';
import { obterCredenciaisGoogleCalendar } from './config';

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

/** Renova o token um minuto antes de expirar, para evitar corrida. */
const MARGEM_RENOVACAO_MS = 60_000;

/**
 * Devolve um access token válido, renovando pelo refresh token quando preciso.
 *
 * Os tokens ficam criptografados no banco; nada aqui é logado nem devolvido
 * para o cliente. Retorna `null` quando a conexão não pode mais ser usada — o
 * chamador decide se degrada (free/busy) ou marca o job como falho (sync).
 */
export async function obterAccessTokenValido(
  conexao: IntegracaoGoogleCalendar
): Promise<string | null> {
  const credenciais = obterCredenciaisGoogleCalendar();

  if (!credenciais) {
    return null;
  }

  try {
    if (conexao.expiraEm.getTime() - MARGEM_RENOVACAO_MS > Date.now()) {
      return descriptografar(conexao.accessToken);
    }

    const refreshToken = descriptografar(conexao.refreshToken);

    const resposta = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: credenciais.clientId,
        client_secret: credenciais.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      }),
      cache: 'no-store'
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text();

      logger.error('Falha ao renovar token do Google Calendar', {
        integration: 'google-calendar',
        funcionarioId: conexao.funcionarioId,
        status: resposta.status
      });

      // `invalid_grant` = o profissional revogou o acesso. Desativa a conexão
      // para parar de tentar e mostrar "desconectado" na tela de integrações.
      if (detalhe.includes('invalid_grant')) {
        await prisma.integracaoGoogleCalendar.update({
          where: { id: conexao.id },
          data: {
            ativo: false,
            ultimoErro:
              'Acesso revogado no Google. Reconecte a agenda para voltar a sincronizar.'
          }
        });
      }

      return null;
    }

    const corpo = (await resposta.json()) as {
      access_token: string;
      expires_in: number;
    };

    const expiraEm = new Date(Date.now() + corpo.expires_in * 1000);

    await prisma.integracaoGoogleCalendar.update({
      where: { id: conexao.id },
      data: {
        accessToken: criptografar(corpo.access_token),
        expiraEm,
        ultimoErro: null
      }
    });

    return corpo.access_token;
  } catch (erro) {
    logger.error('Erro ao obter access token do Google Calendar', {
      integration: 'google-calendar',
      funcionarioId: conexao.funcionarioId,
      erro
    });
    return null;
  }
}
