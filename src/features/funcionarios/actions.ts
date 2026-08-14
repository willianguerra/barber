'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import {
  AcessoNegadoError,
  exigirPermissao,
  requireSession,
  sessaoTem
} from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import type { ResultadoAcao } from '@/features/configuracoes/actions';

import {
  atualizarFuncionarioSchema,
  bloqueioSchema,
  criarFuncionarioSchema,
  jornadaSchema
} from './schemas';

function erroDeValidacao(erro: z.ZodError): ResultadoAcao {
  const campos: Record<string, string> = {};

  erro.issues.forEach((issue) => {
    const caminho = issue.path.filter((p) => p !== 'dados').join('.');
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

function revalidar(funcionarioId?: string) {
  revalidatePath('/admin/dashboard/funcionarios');
  if (funcionarioId) {
    revalidatePath(`/admin/dashboard/funcionarios/${funcionarioId}`);
  }
  revalidatePath('/', 'layout');
}

export type ResultadoFuncionario =
  | { ok: true; funcionarioId: string }
  | { ok: false; erro: string; campos?: Record<string, string> };

export async function criarFuncionario(
  dados: unknown
): Promise<ResultadoFuncionario> {
  const session = await exigirPermissao('profissional.gerenciar');
  const parsed = criarFuncionarioSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error) as ResultadoFuncionario;
  }

  const { servicoIds, ...funcionario } = parsed.data;

  try {
    const existente = await prisma.funcionario.findUnique({
      where: { email: funcionario.email },
      select: { id: true }
    });

    if (existente) {
      return {
        ok: false,
        erro: 'Já existe um profissional com este email.',
        campos: { email: 'Email já cadastrado.' }
      };
    }

    const total = await prisma.funcionario.count();

    const criado = await prisma.funcionario.create({
      data: {
        ...funcionario,
        ordem: total,
        servicos: { connect: servicoIds.map((id) => ({ id })) }
      },
      select: { id: true }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'profissional.criado',
      entidade: 'Funcionario',
      entidadeId: criado.id,
      detalhes: { nome: funcionario.nome }
    });

    revalidar();
    return { ok: true, funcionarioId: criado.id };
  } catch (erro) {
    logger.error('Falha ao criar profissional', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar o profissional. Tente novamente.'
    };
  }
}

export async function atualizarFuncionario(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('profissional.gerenciar');
  const parsed = atualizarFuncionarioSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { id, dados } = parsed.data;
  const { servicoIds, ...funcionario } = dados;

  try {
    const conflito = await prisma.funcionario.findUnique({
      where: { email: funcionario.email },
      select: { id: true }
    });

    if (conflito && conflito.id !== id) {
      return {
        ok: false,
        erro: 'Já existe um profissional com este email.',
        campos: { email: 'Email já cadastrado.' }
      };
    }

    if (!funcionario.ativo) {
      // Mesma proteção do interruptor da listagem.
      const agendados = await prisma.agendamento.count({
        where: {
          funcionarioId: id,
          status: { in: ['PENDENTE', 'CONFIRMADO'] },
          data: { gte: new Date() }
        }
      });

      if (agendados > 0) {
        return {
          ok: false,
          erro: `Este profissional tem ${agendados} agendamento(s) futuro(s). Remarque antes de desativar.`,
          campos: { ativo: 'Há agendamentos futuros.' }
        };
      }
    }

    await prisma.funcionario.update({
      where: { id },
      data: {
        ...funcionario,
        servicos: { set: servicoIds.map((servicoId) => ({ id: servicoId })) }
      }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'profissional.atualizado',
      entidade: 'Funcionario',
      entidadeId: id,
      detalhes: { nome: funcionario.nome, ativo: funcionario.ativo }
    });

    revalidar(id);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao atualizar profissional', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar as alterações. Tente novamente.'
    };
  }
}

const alternarSchema = z.object({
  id: z.string().uuid(),
  ativo: z.boolean()
});

export async function alternarFuncionarioAtivo(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('profissional.gerenciar');
  const parsed = alternarSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    if (!parsed.data.ativo) {
      // Desativar alguém com agenda cheia deixaria clientes sem atendimento.
      const agendados = await prisma.agendamento.count({
        where: {
          funcionarioId: parsed.data.id,
          status: { in: ['PENDENTE', 'CONFIRMADO'] },
          data: { gte: new Date() }
        }
      });

      if (agendados > 0) {
        return {
          ok: false,
          erro: `Este profissional tem ${agendados} agendamento(s) futuro(s). Remarque antes de desativar.`
        };
      }
    }

    await prisma.funcionario.update({
      where: { id: parsed.data.id },
      data: { ativo: parsed.data.ativo }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'profissional.atualizado',
      entidade: 'Funcionario',
      entidadeId: parsed.data.id,
      detalhes: { ativo: parsed.data.ativo }
    });

    revalidar(parsed.data.id);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao alterar status do profissional', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível alterar o status. Tente novamente.'
    };
  }
}

/**
 * Substitui a jornada semanal inteira.
 *
 * Reescrever tudo em uma transação evita o instante em que o profissional
 * aparece sem horário nenhum — que faria o motor de disponibilidade cair no
 * fallback do expediente da barbearia e oferecer horários errados.
 */
export async function salvarJornada(entrada: unknown): Promise<ResultadoAcao> {
  const session = await exigirPermissao('profissional.gerenciar');
  const parsed = jornadaSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { funcionarioId, intervalos } = parsed.data;

  try {
    await prisma.$transaction([
      prisma.disponibilidade.deleteMany({ where: { funcionarioId } }),
      prisma.disponibilidade.createMany({
        data: intervalos.map((intervalo) => ({ ...intervalo, funcionarioId }))
      })
    ]);

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'profissional.atualizado',
      entidade: 'Disponibilidade',
      entidadeId: funcionarioId,
      detalhes: { intervalos: intervalos.length }
    });

    revalidar(funcionarioId);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao salvar jornada', {
      funcionarioId,
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar a jornada. Tente novamente.'
    };
  }
}

/**
 * Cria um bloqueio (folga, férias, compromisso).
 *
 * Um profissional pode bloquear a **própria** agenda; bloquear a de outra
 * pessoa exige permissão de gestão.
 */
export async function criarBloqueio(entrada: unknown): Promise<ResultadoAcao> {
  const session = await requireSession();

  if (!session) {
    throw new AcessoNegadoError();
  }

  const parsed = bloqueioSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { funcionarioId, inicio, fim, tipo, motivo } = parsed.data;

  const podeGerenciar = sessaoTem(session, 'profissional.gerenciar');

  if (!podeGerenciar) {
    const proprio = await prisma.funcionario.findFirst({
      where: { id: funcionarioId, usuarioId: session.user.id },
      select: { id: true }
    });

    if (!proprio || !sessaoTem(session, 'agenda.bloquearPropria')) {
      throw new AcessoNegadoError();
    }
  }

  try {
    const conflitos = await prisma.agendamento.count({
      where: {
        funcionarioId,
        status: { in: ['PENDENTE', 'CONFIRMADO'] },
        data: { lt: fim },
        fim: { gt: inicio }
      }
    });

    if (conflitos > 0) {
      return {
        ok: false,
        erro: `Existem ${conflitos} agendamento(s) neste período. Remarque antes de bloquear.`
      };
    }

    await prisma.bloqueioAgenda.create({
      data: { funcionarioId, inicio, fim, tipo, motivo }
    });

    revalidar(funcionarioId);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao criar bloqueio', {
      funcionarioId,
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível criar o bloqueio. Tente novamente.'
    };
  }
}

const removerBloqueioSchema = z.object({ id: z.string().uuid() });

export async function removerBloqueio(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await requireSession();

  if (!session) {
    throw new AcessoNegadoError();
  }

  const parsed = removerBloqueioSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    const bloqueio = await prisma.bloqueioAgenda.findUnique({
      where: { id: parsed.data.id },
      select: { funcionarioId: true }
    });

    if (!bloqueio) {
      return { ok: false, erro: 'Bloqueio não encontrado.' };
    }

    if (!sessaoTem(session, 'profissional.gerenciar')) {
      const proprio = await prisma.funcionario.findFirst({
        where: { id: bloqueio.funcionarioId ?? '', usuarioId: session.user.id },
        select: { id: true }
      });

      if (!proprio || !sessaoTem(session, 'agenda.bloquearPropria')) {
        throw new AcessoNegadoError();
      }
    }

    await prisma.bloqueioAgenda.delete({ where: { id: parsed.data.id } });

    revalidar(bloqueio.funcionarioId ?? undefined);
    return { ok: true };
  } catch (erro) {
    if (erro instanceof AcessoNegadoError) {
      throw erro;
    }

    logger.error('Falha ao remover bloqueio', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível remover o bloqueio. Tente novamente.'
    };
  }
}

const reordenarSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, 'Nada para reordenar.')
});

/**
 * Grava a nova ordem de exibição dos profissionais.
 *
 * A posição vem do índice na lista recebida, e não de um número enviado pelo
 * cliente: assim a sequência é sempre contígua, sem empates nem buracos, mesmo
 * se a tela mandar a lista fora de ordem.
 */
export async function reordenarFuncionarios(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('profissional.gerenciar');
  const parsed = reordenarSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    await prisma.$transaction(
      parsed.data.ids.map((id, indice) =>
        prisma.funcionario.update({ where: { id }, data: { ordem: indice } })
      )
    );

    revalidar();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao reordenar profissionais', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar a ordem. Tente novamente.'
    };
  }
}
