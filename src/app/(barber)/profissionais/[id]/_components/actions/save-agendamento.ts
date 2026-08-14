'use server';

import { AgendamentoOrigem, AgendamentoStatus } from '@prisma/client';
import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { assertHorarioDentroDasRegras } from '@/lib/disponibilidade';
import { isAdminSession, requireSession } from '@/lib/auth-guards';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { aposCriarAgendamento } from '@/lib/agendamentos-efeitos';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import {
  ERRO_GENERICO,
  type ResultadoAgendamento
} from '@/features/agendamentos/resultado';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

interface SaveAgendamentoProps {
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  data: Date | string;
  id?: string;
}

export const saveAgendamento = async (
  params: SaveAgendamentoProps
): Promise<ResultadoAgendamento> => {
  const session = await requireSession();

  if (!session) {
    return { ok: false, erro: 'Faça login para concluir o agendamento.' };
  }

  const usuarioId = isAdminSession(session)
    ? params.usuarioId
    : session.user.id;

  if (
    !usuarioId ||
    !params.funcionarioId ||
    !params.servicoId ||
    !params.data
  ) {
    return { ok: false, erro: 'Preencha todos os campos do agendamento.' };
  }

  if (!isAdminSession(session) && params.usuarioId !== session.user.id) {
    return { ok: false, erro: 'Você não pode agendar para outro cliente.' };
  }

  // Só o fluxo público é limitado: a recepção marca vários horários seguidos e
  // não pode esbarrar num contador feito para conter abuso de cliente.
  if (!isAdminSession(session)) {
    const limite = await verificarRateLimit(
      REGRAS.agendamentoPublico,
      `usuario:${session.user.id}`
    );

    if (!limite.permitido) {
      return {
        ok: false,
        erro: 'Você fez muitos agendamentos em pouco tempo. Aguarde um momento.'
      };
    }
  }

  try {
    return await criar(params, usuarioId, session);
  } catch (erro) {
    // Os validadores de domínio lançam `Error` com mensagem escrita para o
    // usuário. Qualquer outra falha vira mensagem genérica e fica no log.
    if (erro instanceof Error && erro.name === 'Error') {
      return { ok: false, erro: erro.message };
    }

    logger.error('Falha inesperada ao criar agendamento', {
      userId: session.user.id,
      erro
    });

    return { ok: false, erro: ERRO_GENERICO };
  }
};

async function criar(
  params: SaveAgendamentoProps,
  usuarioId: string,
  session: NonNullable<Awaited<ReturnType<typeof requireSession>>>
): Promise<ResultadoAgendamento> {
  const config = await getConfiguracaoAgendamento();

  const agendamentoCriado = await prisma.$transaction(async (tx) => {
    const agendamentoData = await buildAgendamentoData(
      {
        funcionarioId: params.funcionarioId,
        servicoId: params.servicoId,
        usuarioId,
        data: params.data,
        origem: isAdminSession(session)
          ? AgendamentoOrigem.ADMIN
          : AgendamentoOrigem.CLIENTE
      },
      tx
    );

    // Revalidação no servidor imediatamente antes de gravar: a lista de
    // horários que o cliente viu pode ter ficado obsoleta enquanto ele
    // preenchia o formulário.
    await assertHorarioDentroDasRegras(
      {
        funcionarioId: agendamentoData.funcionarioId,
        inicio: agendamentoData.data,
        duracaoMinutos: agendamentoData.duracaoMinutos,
        ignorarAntecedencia: isAdminSession(session)
      },
      tx
    );

    await assertAgendamentoSlotAvailable(
      {
        funcionarioId: agendamentoData.funcionarioId,
        usuarioId: agendamentoData.usuarioId,
        inicio: agendamentoData.data,
        fim: agendamentoData.fim,
        intervaloApos: agendamentoData.intervaloApos
      },
      tx
    );

    const agendamento = await tx.agendamento.create({
      data: {
        ...agendamentoData,
        // Confirmação automática é opção da barbearia; sem ela o agendamento
        // nasce pendente e alguém confirma no painel.
        ...(config.confirmacaoAutomatica
          ? {
              status: AgendamentoStatus.CONFIRMADO,
              confirmadoEm: new Date()
            }
          : {})
      }
    });

    await tx.pagamento.create({
      data: {
        agendamentoId: agendamento.id,
        valor: agendamentoData.valor
      }
    });

    return agendamento;
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.criado',
    entidade: 'Agendamento',
    entidadeId: agendamentoCriado.id
  });

  // Fora da transação de propósito: notificação e Google nunca podem derrubar
  // um agendamento que já está gravado.
  await aposCriarAgendamento(agendamentoCriado.id);

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');

  return { ok: true, id: agendamentoCriado.id };
}
