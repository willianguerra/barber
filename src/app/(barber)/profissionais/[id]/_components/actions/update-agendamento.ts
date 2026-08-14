'use server';

import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import { assertHorarioDentroDasRegras } from '@/lib/disponibilidade';
import { isAdminSession, requireSession } from '@/lib/auth-guards';
import { aposReagendarAgendamento } from '@/lib/agendamentos-efeitos';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import {
  ERRO_GENERICO,
  type ResultadoAgendamento
} from '@/features/agendamentos/resultado';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { addMinutes } from 'date-fns';

interface UpdateAgendamentoProps {
  id: string;
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  data: Date | string;
}

const LOCKED_STATUSES = ['CANCELADO', 'CONCLUIDO', 'NAO_COMPARECEU'];

export const updateAgendamento = async (
  params: UpdateAgendamentoProps
): Promise<ResultadoAgendamento> => {
  const session = await requireSession();
  const { id, funcionarioId, servicoId, usuarioId, data } = params;

  if (!session) {
    return { ok: false, erro: 'Faça login para reagendar.' };
  }

  if (!id || !usuarioId || !funcionarioId || !servicoId || !data) {
    return { ok: false, erro: 'Preencha todos os campos do agendamento.' };
  }

  const existingAgendamento = await prisma.agendamento.findUnique({
    where: { id },
    select: {
      usuarioId: true,
      status: true,
      data: true
    }
  });

  if (!existingAgendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  const ehAdministrativo = isAdminSession(session);

  if (!ehAdministrativo && existingAgendamento.usuarioId !== session.user.id) {
    return { ok: false, erro: 'Você não pode alterar este agendamento.' };
  }

  if (LOCKED_STATUSES.includes(existingAgendamento.status)) {
    return {
      ok: false,
      erro: 'Este agendamento não pode mais ser alterado.'
    };
  }

  // A política de reagendamento vale para o cliente; o balcão precisa
  // conseguir remarcar mesmo em cima da hora.
  if (!ehAdministrativo) {
    const limiteTentativas = await verificarRateLimit(
      REGRAS.reagendamento,
      `usuario:${session.user.id}`
    );

    if (!limiteTentativas.permitido) {
      return {
        ok: false,
        erro: 'Muitas tentativas de reagendamento. Aguarde alguns minutos.'
      };
    }

    const config = await getConfiguracaoAgendamento();

    if (!config.permitirReagendamento) {
      return {
        ok: false,
        erro: 'O reagendamento pelo cliente está desativado. Entre em contato com a barbearia.'
      };
    }

    const limite = addMinutes(new Date(), config.antecedenciaReagendaMin);

    if (existingAgendamento.data < limite) {
      return {
        ok: false,
        erro: `Reagendamentos só são aceitos com ${config.antecedenciaReagendaMin} minutos de antecedência. Entre em contato com a barbearia.`
      };
    }
  }

  try {
    return await reagendar(params, session);
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'Error') {
      return { ok: false, erro: erro.message };
    }

    logger.error('Falha inesperada ao reagendar', {
      appointmentId: id,
      userId: session.user.id,
      erro
    });

    return { ok: false, erro: ERRO_GENERICO };
  }
};

async function reagendar(
  { id, funcionarioId, servicoId, usuarioId, data }: UpdateAgendamentoProps,
  session: NonNullable<Awaited<ReturnType<typeof requireSession>>>
): Promise<ResultadoAgendamento> {
  await prisma.$transaction(async (tx) => {
    const agendamentoData = await buildAgendamentoData(
      {
        funcionarioId,
        servicoId,
        usuarioId: isAdminSession(session) ? usuarioId : session.user.id,
        data
      },
      tx
    );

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
        intervaloApos: agendamentoData.intervaloApos,
        ignoreAgendamentoId: id
      },
      tx
    );

    await tx.agendamento.update({
      where: { id },
      data: {
        ...agendamentoData,
        reagendadoEm: new Date()
      }
    });
  });

  await registrarAuditoria({
    usuarioId: session.user.id,
    acao: 'agendamento.reagendado',
    entidade: 'Agendamento',
    entidadeId: id
  });

  // Fora da transação: refaz lembretes e atualiza o Google sem risco de
  // desfazer o reagendamento já gravado.
  await aposReagendarAgendamento(id);

  revalidatePath('/');
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');

  return { ok: true, id };
}
