'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { exigirPermissao } from '@/lib/auth-guards';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import { USER_ROLES } from '@/lib/roles';
import type { ResultadoAcao } from './actions';

const alterarPapelSchema = z.object({
  usuarioId: z.string().uuid(),
  role: z.enum([
    USER_ROLES.ADMIN,
    USER_ROLES.RECEPCAO,
    USER_ROLES.PROFISSIONAL,
    USER_ROLES.CLIENTE
  ])
});

export async function alterarPapelUsuario(
  dados: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('usuario.gerenciar');
  const parsed = alterarPapelSchema.safeParse(dados);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  const { usuarioId, role } = parsed.data;

  // Um admin não pode se rebaixar: seria fácil ficar sem nenhum administrador.
  if (usuarioId === session.user.id && role !== USER_ROLES.ADMIN) {
    return {
      ok: false,
      erro: 'Você não pode alterar o seu próprio papel de administrador.'
    };
  }

  try {
    const alvo = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { role: true }
    });

    if (!alvo) {
      return { ok: false, erro: 'Usuário não encontrado.' };
    }

    // Rebaixar o último admin deixaria o sistema sem quem configure nada.
    if (alvo.role === USER_ROLES.ADMIN && role !== USER_ROLES.ADMIN) {
      const totalAdmins = await prisma.usuario.count({
        where: { role: USER_ROLES.ADMIN, ativo: true }
      });

      if (totalAdmins <= 1) {
        return {
          ok: false,
          erro: 'Mantenha ao menos um administrador ativo no sistema.'
        };
      }
    }

    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { role }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'usuario.papelAlterado',
      entidade: 'Usuario',
      entidadeId: usuarioId,
      detalhes: { de: alvo.role, para: role }
    });

    revalidatePath('/admin/dashboard/configuracoes/usuarios');
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao alterar papel de usuário', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível alterar o papel. Tente novamente.'
    };
  }
}

const alternarAtivoSchema = z.object({
  usuarioId: z.string().uuid(),
  ativo: z.boolean()
});

export async function alternarUsuarioAtivo(
  dados: unknown
): Promise<ResultadoAcao> {
  const session = await exigirPermissao('usuario.gerenciar');
  const parsed = alternarAtivoSchema.safeParse(dados);

  if (!parsed.success) {
    return { ok: false, erro: 'Dados inválidos.' };
  }

  if (parsed.data.usuarioId === session.user.id) {
    return { ok: false, erro: 'Você não pode desativar a própria conta.' };
  }

  try {
    await prisma.usuario.update({
      where: { id: parsed.data.usuarioId },
      data: { ativo: parsed.data.ativo }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'cliente.desativado',
      entidade: 'Usuario',
      entidadeId: parsed.data.usuarioId,
      detalhes: { ativo: parsed.data.ativo }
    });

    revalidatePath('/admin/dashboard/configuracoes/usuarios');
    return { ok: true };
  } catch (erro) {
    logger.error('Falha ao alterar status de usuário', {
      userId: session.user.id,
      erro
    });
    return {
      ok: false,
      erro: 'Não foi possível alterar o status. Tente novamente.'
    };
  }
}
