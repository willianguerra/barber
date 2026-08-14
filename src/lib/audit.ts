import type { Prisma } from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger, sanitizar } from '@/lib/logger';

export type AcaoAuditavel =
  | 'agendamento.criado'
  | 'agendamento.confirmado'
  | 'agendamento.reagendado'
  | 'agendamento.cancelado'
  | 'agendamento.concluido'
  | 'agendamento.naoCompareceu'
  | 'pagamento.registrado'
  | 'avaliacao.criada'
  | 'cliente.criado'
  | 'cliente.atualizado'
  | 'cliente.desativado'
  | 'profissional.criado'
  | 'profissional.atualizado'
  | 'servico.criado'
  | 'servico.atualizado'
  | 'categoria.criada'
  | 'categoria.atualizada'
  | 'categoria.removida'
  | 'configuracao.atualizada'
  | 'integracao.conectada'
  | 'integracao.desconectada'
  | 'usuario.papelAlterado'
  | 'usuario.senhaRedefinida';

type RegistrarParams = {
  usuarioId?: string | null;
  acao: AcaoAuditavel;
  entidade: string;
  entidadeId?: string | null;
  detalhes?: Prisma.InputJsonValue;
  ip?: string | null;
};

/**
 * Registra uma ação administrativa relevante.
 *
 * Auditoria nunca deve derrubar a operação que a originou: se a escrita do log
 * falhar, o erro é reportado e a ação principal segue. `detalhes` passa pelo
 * mesmo sanitizador do logger, então segredos não chegam à tabela.
 */
export async function registrarAuditoria({
  usuarioId,
  acao,
  entidade,
  entidadeId,
  detalhes,
  ip
}: RegistrarParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ?? null,
        acao,
        entidade,
        entidadeId: entidadeId ?? null,
        detalhes:
          detalhes === undefined
            ? undefined
            : (sanitizar(detalhes) as Prisma.InputJsonValue),
        ip: ip ?? null
      }
    });
  } catch (erro) {
    logger.error('Falha ao gravar log de auditoria', {
      acao,
      entidade,
      entidadeId: entidadeId ?? undefined,
      erro
    });
  }
}
