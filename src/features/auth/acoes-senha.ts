'use server';

import { addMinutes } from 'date-fns';
import { headers } from 'next/headers';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { registrarAuditoria } from '@/lib/audit';
import { gerarToken, hashToken } from '@/lib/crypto';
import { getConfiguracaoEmpresa } from '@/lib/configuracao';
import { obterEmailProvider } from '@/lib/email/provider';
import { emailRecuperacaoSenha } from '@/lib/email/templates';
import { ipDosHeaders, REGRAS, verificarRateLimit } from '@/lib/rate-limit';

/**
 * Recuperação de senha.
 *
 * Duas decisões de segurança que moldam o arquivo inteiro:
 *
 * 1. **A resposta é sempre a mesma**, exista ou não a conta. Dizer "email não
 *    encontrado" transformaria esta tela em um verificador de cadastro — dá
 *    para descobrir quem é cliente da barbearia testando endereços.
 * 2. **O banco guarda só o hash do token**, como nos links de agendamento.
 *    Vazar a tabela não dá acesso a nenhum link de redefinição.
 */

const VALIDADE_MINUTOS = 30;

// Não exportada: um arquivo 'use server' só pode exportar funções async, e a
// mensagem chega ao cliente pelo retorno da própria action.
const MENSAGEM_NEUTRA =
  'Se existir uma conta com esse email, enviamos as instruções para redefinir a senha.';

const SolicitacaoSchema = z.object({
  email: z.string().trim().email('Informe um email válido.').toLowerCase()
});

const RedefinicaoSchema = z.object({
  token: z.string().min(1, 'Link inválido.'),
  senha: z
    .string()
    .min(8, 'A senha deve ter no mínimo 8 caracteres.')
    .max(72, 'A senha é muito longa.')
});

export type ResultadoSenha =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

function urlBase() {
  return (
    process.env.NEXTAUTH_URL?.replace(/\/$/, '') ?? 'http://localhost:3000'
  );
}

export async function solicitarRecuperacaoSenha(entrada: {
  email: string;
}): Promise<ResultadoSenha> {
  const parsed = SolicitacaoSchema.safeParse(entrada);

  if (!parsed.success) {
    return {
      ok: false,
      erro: parsed.error.issues[0]?.message ?? 'Informe um email válido.'
    };
  }

  const { email } = parsed.data;
  const ip = ipDosHeaders(await headers());

  // Duas contagens: por IP contém varredura de endereços; por email contém o
  // envio repetido para uma vítima específica (email bombing).
  const [porIp, porEmail] = await Promise.all([
    verificarRateLimit(REGRAS.recuperarSenha, `ip:${ip}`),
    verificarRateLimit(REGRAS.recuperarSenha, `email:${email}`)
  ]);

  if (!porIp.permitido || !porEmail.permitido) {
    // Mesmo bloqueado, devolve a mensagem neutra: revelar o bloqueio por email
    // também diria que aquele endereço existe.
    return { ok: true, mensagem: MENSAGEM_NEUTRA };
  }

  try {
    const usuario = await prisma.usuario.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, ativo: true },
      select: { id: true, nome: true, email: true }
    });

    if (usuario?.email) {
      const token = gerarToken(32);

      await prisma.$transaction(async (tx) => {
        // Um pedido novo invalida os anteriores: dois links válidos ao mesmo
        // tempo só ampliam a janela de ataque.
        await tx.passwordResetToken.deleteMany({
          where: { usuarioId: usuario.id, usadoEm: null }
        });

        await tx.passwordResetToken.create({
          data: {
            usuarioId: usuario.id,
            tokenHash: hashToken(token),
            expiraEm: addMinutes(new Date(), VALIDADE_MINUTOS)
          }
        });
      });

      const empresa = await getConfiguracaoEmpresa();
      const conteudo = emailRecuperacaoSenha(
        {
          nome: usuario.nome,
          link: `${urlBase()}/redefinir-senha?token=${token}`,
          validadeMinutos: VALIDADE_MINUTOS
        },
        empresa
      );

      const envio = await obterEmailProvider().enviar({
        para: usuario.email,
        assunto: conteudo.assunto,
        html: conteudo.html,
        texto: conteudo.texto
      });

      if (!envio.ok) {
        logger.error('Falha ao enviar email de recuperação de senha', {
          userId: usuario.id,
          erro: envio.erro
        });
      }
    }
  } catch (erro) {
    // Nem o erro muda a resposta: qualquer diferença observável vira oráculo.
    logger.error('Falha ao processar pedido de recuperação de senha', { erro });
  }

  return { ok: true, mensagem: MENSAGEM_NEUTRA };
}

export async function redefinirSenha(entrada: {
  token: string;
  senha: string;
}): Promise<ResultadoSenha> {
  const parsed = RedefinicaoSchema.safeParse(entrada);

  if (!parsed.success) {
    return {
      ok: false,
      erro: parsed.error.issues[0]?.message ?? 'Dados inválidos.'
    };
  }

  const ip = ipDosHeaders(await headers());
  const limite = await verificarRateLimit(
    REGRAS.recuperarSenha,
    `redefinir:${ip}`
  );

  if (!limite.permitido) {
    return { ok: false, erro: 'Muitas tentativas. Aguarde alguns minutos.' };
  }

  const registro = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
    select: { id: true, usuarioId: true, expiraEm: true, usadoEm: true }
  });

  const expirado = registro ? registro.expiraEm <= new Date() : false;

  if (!registro || registro.usadoEm || expirado) {
    return {
      ok: false,
      erro: 'Este link não é mais válido. Peça uma nova redefinição.'
    };
  }

  try {
    const senhaHash = await bcrypt.hash(parsed.data.senha, 12);

    await prisma.$transaction(async (tx) => {
      // Condicional no `usadoEm`: se dois envios chegarem juntos, só o primeiro
      // altera a linha e apenas ele troca a senha.
      const consumido = await tx.passwordResetToken.updateMany({
        where: { id: registro.id, usadoEm: null },
        data: { usadoEm: new Date() }
      });

      if (consumido.count === 0) {
        throw new Error('token-consumido');
      }

      await tx.usuario.update({
        where: { id: registro.usuarioId },
        data: { senha: senhaHash }
      });

      await tx.passwordResetToken.deleteMany({
        where: { usuarioId: registro.usuarioId, usadoEm: null }
      });
    });
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'token-consumido') {
      return {
        ok: false,
        erro: 'Este link não é mais válido. Peça uma nova redefinição.'
      };
    }

    logger.error('Falha ao redefinir senha', {
      userId: registro.usuarioId,
      erro
    });

    return {
      ok: false,
      erro: 'Não foi possível redefinir a senha. Tente novamente.'
    };
  }

  await registrarAuditoria({
    usuarioId: registro.usuarioId,
    acao: 'usuario.senhaRedefinida',
    entidade: 'Usuario',
    entidadeId: registro.usuarioId
  });

  return {
    ok: true,
    mensagem: 'Senha alterada. Você já pode entrar com a nova senha.'
  };
}
