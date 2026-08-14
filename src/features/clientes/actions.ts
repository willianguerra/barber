'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { exigirPermissao } from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { USER_ROLES } from '@/lib/roles';
import type { ResultadoAcao } from '@/features/configuracoes/actions';

import { atualizarClienteSchema, criarClienteSchema } from './schemas';
import { encontrarClientePorTelefone } from './queries';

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

export type ResultadoCriarCliente =
  | { ok: true; clienteId: string }
  | { ok: false; erro: string; campos?: Record<string, string> };

export async function criarCliente(
  dados: unknown
): Promise<ResultadoCriarCliente> {
  const session = await exigirPermissao('cliente.gerenciar');
  const parsed = criarClienteSchema.safeParse(dados);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error) as ResultadoCriarCliente;
  }

  const { nome, telefone, whatsapp, email, observacoes } = parsed.data;

  try {
    if (telefone) {
      const existente = await encontrarClientePorTelefone(telefone);

      if (existente) {
        return {
          ok: false,
          erro: `Já existe um cliente com este telefone: ${existente.nome}.`,
          campos: { telefone: 'Telefone já cadastrado.' }
        };
      }
    }

    if (email) {
      const existente = await prisma.usuario.findUnique({ where: { email } });

      if (existente) {
        return {
          ok: false,
          erro: 'Já existe um usuário com este email.',
          campos: { email: 'Email já cadastrado.' }
        };
      }
    }

    const cliente = await prisma.usuario.create({
      data: {
        nome,
        telefone,
        whatsapp,
        email,
        observacoes,
        role: USER_ROLES.CLIENTE
      },
      select: { id: true }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'cliente.criado',
      entidade: 'Usuario',
      entidadeId: cliente.id,
      detalhes: { nome }
    });

    revalidatePath('/admin/dashboard/clientes');
    return { ok: true, clienteId: cliente.id };
  } catch (erro) {
    logger.error('Falha ao criar cliente', { userId: session.user.id, erro });
    return {
      ok: false,
      erro: 'Não foi possível salvar o cliente. Tente novamente.'
    };
  }
}

export async function atualizarCliente(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('cliente.gerenciar');
  const parsed = atualizarClienteSchema.safeParse(entrada);

  if (!parsed.success) {
    return erroDeValidacao(parsed.error);
  }

  const { id, dados } = parsed.data;

  try {
    if (dados.email) {
      const existente = await prisma.usuario.findUnique({
        where: { email: dados.email },
        select: { id: true }
      });

      if (existente && existente.id !== id) {
        return {
          ok: false,
          erro: 'Já existe um usuário com este email.',
          campos: { email: 'Email já cadastrado.' }
        };
      }
    }

    await prisma.usuario.update({
      where: { id },
      data: {
        nome: dados.nome,
        telefone: dados.telefone,
        whatsapp: dados.whatsapp,
        email: dados.email,
        observacoes: dados.observacoes
      }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'cliente.atualizado',
      entidade: 'Usuario',
      entidadeId: id
    });

    revalidatePath('/admin/dashboard/clientes');
    revalidatePath(`/admin/dashboard/clientes/${id}`);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao atualizar cliente', {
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

export async function alternarClienteAtivo(
  entrada: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('cliente.gerenciar');
  const parsed = alternarSchema.safeParse(entrada);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  try {
    await prisma.usuario.update({
      where: { id: parsed.data.id },
      data: { ativo: parsed.data.ativo }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'cliente.desativado',
      entidade: 'Usuario',
      entidadeId: parsed.data.id,
      detalhes: { ativo: parsed.data.ativo }
    });

    revalidatePath('/admin/dashboard/clientes');
    revalidatePath(`/admin/dashboard/clientes/${parsed.data.id}`);
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao alterar status do cliente', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível alterar o status. Tente novamente.'
    };
  }
}
