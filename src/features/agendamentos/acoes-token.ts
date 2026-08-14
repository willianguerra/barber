'use server';

import { addMinutes } from 'date-fns';
import { revalidatePath } from 'next/cache';
import { AgendamentoStatus } from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { registrarAuditoria } from '@/lib/audit';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { assertAgendamentoSlotAvailable } from '@/lib/agendamentos';
import { assertHorarioDentroDasRegras } from '@/lib/disponibilidade';
import {
  aposCancelarAgendamento,
  aposReagendarAgendamento
} from '@/lib/agendamentos-efeitos';
import { REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import {
  ERRO_GENERICO,
  type ResultadoAgendamento
} from '@/features/agendamentos/resultado';
import {
  ACAO_GERENCIAR,
  MENSAGENS_TOKEN,
  validarTokenAgendamento
} from '@/features/agendamentos/token';

/**
 * Ações que o cliente executa pelo link do email, **sem estar logado**.
 *
 * O token substitui a sessão, então tudo que a versão autenticada checava
 * continua valendo aqui — com uma diferença: não existe caminho "administrativo"
 * neste arquivo. Quem chega por link é sempre o cliente, e as políticas de
 * cancelamento e reagendamento se aplicam sem exceção.
 */

const STATUS_FINALIZADOS: AgendamentoStatus[] = [
  AgendamentoStatus.CONCLUIDO,
  AgendamentoStatus.NAO_COMPARECEU
];

type EntradaBase = {
  agendamentoId: string;
  token: string;
};

type AgendamentoAberto = {
  id: string;
  usuarioId: string;
  funcionarioId: string;
  servicoId: string;
  status: AgendamentoStatus;
  data: Date;
  duracaoMinutos: number;
};

type Abertura =
  | { ok: false; erro: string }
  | { ok: true; agendamento: AgendamentoAberto };

/**
 * Valida o token e devolve o agendamento.
 *
 * O rate limit é chaveado pelo id do agendamento: sem sessão não há usuário
 * para contar, e o IP muda de rede para rede. Como o id só é útil junto do
 * token, limitar por ele contém repetição contra um alvo específico.
 */
async function abrirPorToken(
  entrada: EntradaBase,
  regra: (typeof REGRAS)[keyof typeof REGRAS]
): Promise<Abertura> {
  const limite = await verificarRateLimit(
    regra,
    `agendamento:${entrada.agendamentoId}`
  );

  if (!limite.permitido) {
    return {
      ok: false,
      erro: 'Muitas tentativas seguidas. Aguarde alguns minutos.'
    };
  }

  const validacao = await validarTokenAgendamento({
    agendamentoId: entrada.agendamentoId,
    token: entrada.token,
    acao: ACAO_GERENCIAR
  });

  if (!validacao.ok) {
    return { ok: false, erro: MENSAGENS_TOKEN[validacao.motivo] };
  }

  const agendamento = await prisma.agendamento.findUnique({
    where: { id: entrada.agendamentoId },
    select: {
      id: true,
      usuarioId: true,
      funcionarioId: true,
      servicoId: true,
      status: true,
      data: true,
      duracaoMinutos: true
    }
  });

  if (!agendamento) {
    return { ok: false, erro: 'Agendamento não encontrado.' };
  }

  return { ok: true, agendamento };
}

export async function cancelarAgendamentoPorToken(
  entrada: EntradaBase & { motivo?: string }
): Promise<ResultadoAgendamento> {
  const aberto = await abrirPorToken(entrada, REGRAS.cancelamento);

  if (!aberto.ok) {
    return aberto;
  }

  const { agendamento } = aberto;

  if (agendamento.status === AgendamentoStatus.CANCELADO) {
    return { ok: true, id: agendamento.id };
  }

  if (STATUS_FINALIZADOS.includes(agendamento.status)) {
    return {
      ok: false,
      erro: 'Este atendimento já foi finalizado e não pode ser cancelado.'
    };
  }

  const config = await getConfiguracaoAgendamento();

  if (!config.permitirCancelamento) {
    return {
      ok: false,
      erro: 'O cancelamento pelo site está desativado. Entre em contato com a barbearia.'
    };
  }

  const prazo = addMinutes(new Date(), config.antecedenciaCancelaMin);

  if (agendamento.data < prazo) {
    return {
      ok: false,
      erro: `Cancelamentos só são aceitos com ${config.antecedenciaCancelaMin} minutos de antecedência. Entre em contato com a barbearia.`
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.agendamento.update({
        where: { id: agendamento.id },
        data: {
          status: AgendamentoStatus.CANCELADO,
          canceladoEm: new Date(),
          canceladoPorId: agendamento.usuarioId,
          motivoCancelamento: entrada.motivo?.trim() || null
        }
      });

      await tx.pagamento.updateMany({
        where: { agendamentoId: agendamento.id, status: 'PENDENTE' },
        data: { status: 'CANCELADO' }
      });
    });
  } catch (erro) {
    logger.error('Falha ao cancelar agendamento por link', {
      appointmentId: agendamento.id,
      erro
    });

    return {
      ok: false,
      erro: 'Não foi possível cancelar o agendamento. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: agendamento.usuarioId,
    acao: 'agendamento.cancelado',
    entidade: 'Agendamento',
    entidadeId: agendamento.id,
    // Distingue do cancelamento feito no painel sem inventar uma ação nova:
    // quem audita filtra por ação e lê a origem no detalhe.
    detalhes: { origem: 'link-cliente' }
  });

  await aposCancelarAgendamento(agendamento.id);

  revalidatePath(`/agendamento/${agendamento.id}`);
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');

  return { ok: true, id: agendamento.id };
}

export async function reagendarAgendamentoPorToken(
  entrada: EntradaBase & { data: string }
): Promise<ResultadoAgendamento> {
  const aberto = await abrirPorToken(entrada, REGRAS.reagendamento);

  if (!aberto.ok) {
    return aberto;
  }

  const { agendamento } = aberto;

  if (agendamento.status === AgendamentoStatus.CANCELADO) {
    return {
      ok: false,
      erro: 'Este agendamento foi cancelado. Faça um novo agendamento.'
    };
  }

  if (STATUS_FINALIZADOS.includes(agendamento.status)) {
    return { ok: false, erro: 'Este atendimento já foi finalizado.' };
  }

  const novaData = new Date(entrada.data);

  if (Number.isNaN(novaData.getTime())) {
    return { ok: false, erro: 'Escolha um horário válido.' };
  }

  const config = await getConfiguracaoAgendamento();

  if (!config.permitirReagendamento) {
    return {
      ok: false,
      erro: 'O reagendamento pelo site está desativado. Entre em contato com a barbearia.'
    };
  }

  const prazo = addMinutes(new Date(), config.antecedenciaReagendaMin);

  if (agendamento.data < prazo) {
    return {
      ok: false,
      erro: `Reagendamentos só são aceitos com ${config.antecedenciaReagendaMin} minutos de antecedência. Entre em contato com a barbearia.`
    };
  }

  try {
    // Pelo link o cliente só muda o horário. Trocar de serviço ou de
    // profissional mudaria preço e duração — isso é um agendamento novo.
    const fim = addMinutes(novaData, agendamento.duracaoMinutos);

    await prisma.$transaction(async (tx) => {
      await assertHorarioDentroDasRegras(
        {
          funcionarioId: agendamento.funcionarioId,
          inicio: novaData,
          duracaoMinutos: agendamento.duracaoMinutos
        },
        tx
      );

      const atual = await tx.agendamento.findUniqueOrThrow({
        where: { id: agendamento.id },
        select: { intervaloApos: true }
      });

      await assertAgendamentoSlotAvailable(
        {
          funcionarioId: agendamento.funcionarioId,
          usuarioId: agendamento.usuarioId,
          inicio: novaData,
          fim,
          intervaloApos: atual.intervaloApos,
          ignoreAgendamentoId: agendamento.id
        },
        tx
      );

      await tx.agendamento.update({
        where: { id: agendamento.id },
        data: { data: novaData, fim, reagendadoEm: new Date() }
      });
    });
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'Error') {
      return { ok: false, erro: erro.message };
    }

    logger.error('Falha ao reagendar por link', {
      appointmentId: agendamento.id,
      erro
    });

    return { ok: false, erro: ERRO_GENERICO };
  }

  await registrarAuditoria({
    usuarioId: agendamento.usuarioId,
    acao: 'agendamento.reagendado',
    entidade: 'Agendamento',
    entidadeId: agendamento.id,
    detalhes: { origem: 'link-cliente' }
  });

  await aposReagendarAgendamento(agendamento.id);

  revalidatePath(`/agendamento/${agendamento.id}`);
  revalidatePath('/agendamentos');
  revalidatePath('/admin/dashboard/agendamento');

  return { ok: true, id: agendamento.id };
}
