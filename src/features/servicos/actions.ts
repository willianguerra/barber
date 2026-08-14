'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { exigirPermissao } from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import type { ResultadoAcao } from '@/features/configuracoes/actions';

import {
  atualizarCategoriaSchema,
  atualizarServicoSchema,
  categoriaSchema,
  criarServicoSchema,
  removerCategoriaSchema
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

function revalidar(servicoId?: string) {
  revalidatePath('/admin/dashboard/servicos');
  if (servicoId) {
    revalidatePath(`/admin/dashboard/servicos/${servicoId}`);
  }
  // A página pública lista serviços por profissional.
  revalidatePath('/', 'layout');
}

export type ResultadoServico =
  | { ok: true; servicoId: string }
  | { ok: false; erro: string; campos?: Record<string, string> };

export async function criarServico(dados: unknown): Promise<ResultadoServico> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = criarServicoSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error) as ResultadoServico;
  }

  const { funcionarioIds, ...servico } = parsed.data;

  try {
    const criado = await prisma.servico.create({
      data: {
        ...servico,
        funcionarios: { connect: funcionarioIds.map((id) => ({ id })) }
      },
      select: { id: true }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'servico.criado',
      entidade: 'Servico',
      entidadeId: criado.id,
      detalhes: { nome: servico.nome }
    });

    revalidar();
    return { ok: true, servicoId: criado.id };
  } catch (erro) {
    logger.error('Falha ao criar serviço', { userId: session.user.id, erro });
    return {
      ok: false,
      erro: 'Não foi possível salvar o serviço. Tente novamente.'
    };
  }
}

export async function atualizarServico(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = atualizarServicoSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { id, dados } = parsed.data;
  const { funcionarioIds, ...servico } = dados;

  try {
    if (!servico.ativo) {
      // Mesma proteção do interruptor da listagem: desativar pelo formulário
      // não pode ser um atalho para furar a regra.
      const agendados = await prisma.agendamento.count({
        where: {
          servicoId: id,
          status: { in: ['PENDENTE', 'CONFIRMADO'] },
          data: { gte: new Date() }
        }
      });

      if (agendados > 0) {
        return {
          ok: false,
          erro: `Este serviço tem ${agendados} agendamento(s) futuro(s). Atenda ou remarque antes de desativar.`,
          campos: { ativo: 'Há agendamentos futuros.' }
        };
      }
    }

    await prisma.servico.update({
      where: { id },
      data: {
        ...servico,
        // `set` substitui a lista inteira: quem foi desmarcado no formulário
        // deixa de executar o serviço.
        funcionarios: {
          set: funcionarioIds.map((funcionarioId) => ({ id: funcionarioId }))
        }
      }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'servico.atualizado',
      entidade: 'Servico',
      entidadeId: id,
      detalhes: { nome: servico.nome, ativo: servico.ativo }
    });

    revalidar(id);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao atualizar serviço', {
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

/**
 * Ativa/desativa um serviço.
 *
 * Desativar é o "excluir" do produto: agendamentos passados referenciam o
 * serviço e apagá-lo quebraria o histórico e o financeiro. Serviço inativo
 * some do fluxo público mas continua visível na gestão, então dá para reativar.
 */
export async function alternarServicoAtivo(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = alternarSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    if (!parsed.data.ativo) {
      // Avisa antes de desativar algo que já tem gente marcada.
      const agendados = await prisma.agendamento.count({
        where: {
          servicoId: parsed.data.id,
          status: { in: ['PENDENTE', 'CONFIRMADO'] },
          data: { gte: new Date() }
        }
      });

      if (agendados > 0) {
        return {
          ok: false,
          erro: `Este serviço tem ${agendados} agendamento(s) futuro(s). Atenda ou remarque antes de desativar.`
        };
      }
    }

    await prisma.servico.update({
      where: { id: parsed.data.id },
      data: { ativo: parsed.data.ativo }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'servico.atualizado',
      entidade: 'Servico',
      entidadeId: parsed.data.id,
      detalhes: { ativo: parsed.data.ativo }
    });

    revalidar(parsed.data.id);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao alterar status do serviço', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível alterar o status. Tente novamente.'
    };
  }
}

const reordenarSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, 'Nada para reordenar.')
});

/**
 * Grava a nova ordem de exibição dos serviços.
 *
 * A posição vem do índice na lista recebida, e não de um número enviado pelo
 * cliente: assim a sequência é sempre contígua, sem empates nem buracos, mesmo
 * se a tela mandar a lista fora de ordem.
 */
export async function reordenarServicos(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = reordenarSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    await prisma.$transaction(
      parsed.data.ids.map((id, indice) =>
        prisma.servico.update({ where: { id }, data: { ordem: indice } })
      )
    );

    revalidar();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao reordenar serviços', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar a ordem. Tente novamente.'
    };
  }
}

export async function criarCategoria(dados: unknown): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = categoriaSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  try {
    const total = await prisma.categoriaServico.count();

    const criada = await prisma.categoriaServico.create({
      data: { ...parsed.data, ordem: total },
      select: { id: true }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'categoria.criada',
      entidade: 'CategoriaServico',
      entidadeId: criada.id,
      detalhes: { nome: parsed.data.nome }
    });

    revalidar();
    return { ok: true };
  } catch (erro) {
    // `nome` é único: nome repetido cai aqui.
    logger.error('Falha ao criar categoria', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível criar a categoria. Verifique se o nome já existe.'
    };
  }
}

export async function atualizarCategoria(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = atualizarCategoriaSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { id, dados } = parsed.data;

  try {
    await prisma.categoriaServico.update({ where: { id }, data: dados });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'categoria.atualizada',
      entidade: 'CategoriaServico',
      entidadeId: id,
      detalhes: { nome: dados.nome }
    });

    revalidar();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao atualizar categoria', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível salvar a categoria. Verifique se o nome já existe.'
    };
  }
}

/**
 * Remove uma categoria vazia.
 *
 * A relação em `Servico` é `onDelete: SetNull`, então apagar uma categoria com
 * serviços dentro **funcionaria** — e desagruparia todos eles em silêncio. Por
 * isso a remoção é bloqueada enquanto houver serviço vinculado: quem quiser
 * excluir move os serviços antes, de forma consciente.
 */
export async function removerCategoria(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('servico.gerenciar');
  const parsed = removerCategoriaSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  const { id } = parsed.data;

  try {
    const categoria = await prisma.categoriaServico.findUnique({
      where: { id },
      select: { nome: true, _count: { select: { servicos: true } } }
    });

    if (!categoria) {
      return { ok: false, erro: 'Categoria não encontrada.' };
    }

    if (categoria._count.servicos > 0) {
      return {
        ok: false,
        erro: `Esta categoria tem ${categoria._count.servicos} serviço(s). Mova-os para outra categoria antes de excluir.`
      };
    }

    await prisma.categoriaServico.delete({ where: { id } });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'categoria.removida',
      entidade: 'CategoriaServico',
      entidadeId: id,
      detalhes: { nome: categoria.nome }
    });

    revalidar();
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao remover categoria', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível excluir a categoria. Tente novamente.'
    };
  }
}
