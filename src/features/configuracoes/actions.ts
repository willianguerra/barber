'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { exigirPermissao } from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { SINGLETON_ID } from '@/lib/configuracao';
import {
  agendamentoConfigSchema,
  aparenciaSchema,
  empresaSchema,
  horariosFuncionamentoSchema,
  notificacoesSchema
} from './schemas';

export type ResultadoAcao =
  | { ok: true }
  | { ok: false; erro: string; campos?: Record<string, string> };

function erroDeValidacao(erro: z.ZodError): ResultadoAcao {
  const campos: Record<string, string> = {};

  erro.issues.forEach((issue) => {
    const caminho = issue.path.join('.');
    if (caminho && !campos[caminho]) {
      campos[caminho] = issue.message;
    }
  });

  return {
    ok: false,
    erro: erro.issues[0]?.message ?? 'Dados inválidos.',
    campos
  };
}

/**
 * Toda tela do painel que mostra dados da empresa é revalidada junto — o
 * público (`/`, `/profissionais`) também, porque logo, cores e horários
 * aparecem lá.
 */
function revalidarTudo() {
  revalidatePath('/', 'layout');
}

export async function salvarEmpresa(dados: unknown): Promise<ResultadoAcao> {
  const session = await exigirPermissao('configuracao.gerenciar');
  const parsed = empresaSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    await prisma.configuracaoEmpresa.upsert({
      where: { id: SINGLETON_ID },
      update: parsed.data,
      create: { id: SINGLETON_ID, ...parsed.data }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoEmpresa',
      entidadeId: SINGLETON_ID,
      detalhes: { secao: 'empresa' }
    });

    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar configurações da empresa', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar as configurações. Tente novamente.'
    };
  }
}

export async function salvarAparencia(dados: unknown): Promise<ResultadoAcao> {
  const session = await exigirPermissao('configuracao.gerenciar');
  const parsed = aparenciaSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    await prisma.configuracaoEmpresa.upsert({
      where: { id: SINGLETON_ID },
      update: parsed.data,
      create: { id: SINGLETON_ID, ...parsed.data }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoEmpresa',
      entidadeId: SINGLETON_ID,
      detalhes: { secao: 'aparencia' }
    });

    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar aparência', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar a aparência. Tente novamente.'
    };
  }
}

export async function salvarConfiguracaoAgendamento(
  dados: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('configuracao.gerenciar');
  const parsed = agendamentoConfigSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    await prisma.configuracaoAgendamento.upsert({
      where: { id: SINGLETON_ID },
      update: parsed.data,
      create: { id: SINGLETON_ID, ...parsed.data }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoAgendamento',
      entidadeId: SINGLETON_ID
    });

    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar configurações de agendamento', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar as configurações. Tente novamente.'
    };
  }
}

export async function salvarHorariosFuncionamento(
  dados: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('configuracao.gerenciar');
  const parsed = horariosFuncionamentoSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    // Substituição atômica: a grade toda é reescrita, então nunca há um
    // instante em que o estabelecimento aparece sem horário.
    await prisma.$transaction([
      prisma.horarioFuncionamento.deleteMany(),
      prisma.horarioFuncionamento.createMany({
        data: parsed.data.intervalos
      })
    ]);

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'HorarioFuncionamento',
      detalhes: { intervalos: parsed.data.intervalos.length }
    });

    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar horários de funcionamento', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar os horários. Tente novamente.'
    };
  }
}

export async function salvarPreferenciasNotificacao(
  dados: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('configuracao.gerenciar');
  const parsed = notificacoesSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    await prisma.$transaction(
      parsed.data.preferencias.map((preferencia) =>
        prisma.configuracaoNotificacao.upsert({
          where: {
            evento_canal: {
              evento: preferencia.evento,
              canal: preferencia.canal
            }
          },
          update: { ativo: preferencia.ativo },
          create: preferencia
        })
      )
    );

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoNotificacao'
    });

    revalidarTudo();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar preferências de notificação', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar as preferências. Tente novamente.'
    };
  }
}
