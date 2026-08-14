import { TokenAgendamentoAcao } from '@prisma/client';

import prisma from '@/lib/prisma';
import { hashToken } from '@/lib/crypto';

/**
 * Validação do link seguro que o cliente recebe por email/WhatsApp.
 *
 * O banco guarda apenas o **hash** do token, então a busca é feita pelo hash do
 * valor recebido — vazar a tabela não revela nenhum link. Conhecer o
 * `/agendamento/{uuid}` também não basta: sem o token a página não abre.
 *
 * Qualquer inconsistência (token de outro agendamento, ação errada, registro
 * inexistente) devolve o mesmo motivo `invalido`. Distinguir os casos diria a
 * quem está sondando *qual* parte do link acertou.
 */

export type MotivoRecusaToken = 'ausente' | 'invalido' | 'expirado' | 'usado';

export const MENSAGENS_TOKEN: Record<MotivoRecusaToken, string> = {
  ausente: 'Link incompleto. Abra o endereço exatamente como recebeu.',
  invalido: 'Este link não é válido. Peça um novo à barbearia.',
  expirado: 'Este link expirou. Entre em contato com a barbearia.',
  usado: 'Este link já foi utilizado.'
};

export type TokenValidado = {
  tokenId: string;
  agendamentoId: string;
};

export type ResultadoToken =
  | { ok: true; token: TokenValidado }
  | { ok: false; motivo: MotivoRecusaToken };

export async function validarTokenAgendamento(params: {
  agendamentoId: string;
  token: string | undefined | null;
  acao: TokenAgendamentoAcao;
  /** Recusa tokens já usados. Ligado para avaliação, desligado para gerenciar. */
  usoUnico?: boolean;
  agora?: Date;
}): Promise<ResultadoToken> {
  const {
    agendamentoId,
    token,
    acao,
    usoUnico = false,
    agora = new Date()
  } = params;

  if (!token) {
    return { ok: false, motivo: 'ausente' };
  }

  const registro = await prisma.tokenAgendamento.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      agendamentoId: true,
      acao: true,
      expiraEm: true,
      usadoEm: true
    }
  });

  if (
    !registro ||
    registro.agendamentoId !== agendamentoId ||
    registro.acao !== acao
  ) {
    return { ok: false, motivo: 'invalido' };
  }

  if (registro.expiraEm <= agora) {
    return { ok: false, motivo: 'expirado' };
  }

  if (usoUnico && registro.usadoEm) {
    return { ok: false, motivo: 'usado' };
  }

  return {
    ok: true,
    token: { tokenId: registro.id, agendamentoId: registro.agendamentoId }
  };
}

/** Marca o token como consumido. Usado pela avaliação, que é de uso único. */
export async function marcarTokenUsado(tokenId: string) {
  await prisma.tokenAgendamento.update({
    where: { id: tokenId },
    data: { usadoEm: new Date() }
  });
}

export const ACAO_GERENCIAR = TokenAgendamentoAcao.GERENCIAR;
export const ACAO_AVALIAR = TokenAgendamentoAcao.AVALIAR;
