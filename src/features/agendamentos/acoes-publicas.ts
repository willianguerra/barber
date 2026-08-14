'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { AgendamentoOrigem, AgendamentoStatus } from '@prisma/client';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { registrarAuditoria } from '@/lib/audit';
import { requireSession } from '@/lib/auth-guards';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import {
  assertAgendamentoSlotAvailable,
  buildAgendamentoData
} from '@/lib/agendamentos';
import {
  assertHorarioDentroDasRegras,
  QUALQUER_PROFISSIONAL
} from '@/lib/disponibilidade';
import { aposCriarAgendamento } from '@/lib/agendamentos-efeitos';
import { ipDosHeaders, REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import { USER_ROLES } from '@/lib/roles';
import { encontrarClientePorTelefone } from '@/features/clientes/queries';
import { normalizarTelefone } from '@/features/clientes/schemas';
import {
  ERRO_GENERICO,
  type ResultadoAgendamento
} from '@/features/agendamentos/resultado';

/**
 * Agendamento pelo fluxo público em etapas.
 *
 * Cobre os dois casos que o fluxo antigo não cobria:
 *
 * - **Qualquer profissional disponível.** O cliente escolhe o horário e o
 *   sistema escolhe quem atende, tentando os candidatos em ordem dentro da
 *   mesma transação. Se o primeiro perder o horário para outra pessoa entre a
 *   consulta e a gravação, o próximo é tentado — em vez de o cliente receber
 *   "horário ocupado" com a agenda ainda tendo vaga.
 * - **Visitante.** Sem login, identificado por telefone. O número já existente
 *   reaproveita o cadastro (comparando só os dígitos), então o histórico do
 *   cliente não se fragmenta em vários registros.
 */

const visitanteSchema = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome.').max(120),
  telefone: z
    .string()
    .trim()
    .min(10, 'Informe um telefone com DDD.')
    .max(20, 'Telefone inválido.'),
  email: z
    .string()
    .trim()
    .email('Email inválido.')
    .toLowerCase()
    .optional()
    .or(z.literal('').transform(() => undefined))
});

const entradaSchema = z.object({
  servicoId: z.string().uuid('Escolha um serviço.'),
  funcionarioId: z.union([z.string().uuid(), z.literal(QUALQUER_PROFISSIONAL)]),
  data: z.string().min(1, 'Escolha um horário.'),
  observacao: z.string().trim().max(500).optional(),
  visitante: visitanteSchema.optional()
});

export type EntradaAgendamentoPublico = z.input<typeof entradaSchema>;

/** Ordem de tentativa quando o cliente aceita qualquer profissional. */
async function candidatosParaServico(servicoId: string, preferido?: string) {
  const servico = await prisma.servico.findFirst({
    where: { id: servicoId, ativo: true },
    select: {
      funcionarios: {
        where: { ativo: true },
        select: { id: true },
        orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
      }
    }
  });

  const ids = servico?.funcionarios.map((funcionario) => funcionario.id) ?? [];

  if (!preferido) {
    return ids;
  }

  return ids.includes(preferido) ? [preferido] : [];
}

async function resolverCliente(
  visitante: z.infer<typeof visitanteSchema> | undefined,
  permitirSemLogin: boolean
): Promise<{ ok: true; usuarioId: string } | { ok: false; erro: string }> {
  const session = await requireSession();

  if (session) {
    return { ok: true, usuarioId: session.user.id };
  }

  if (!permitirSemLogin) {
    return { ok: false, erro: 'Faça login para concluir o agendamento.' };
  }

  if (!visitante) {
    return { ok: false, erro: 'Informe seus dados para concluir.' };
  }

  const existente = await encontrarClientePorTelefone(visitante.telefone);

  if (existente) {
    if (!existente.ativo) {
      return {
        ok: false,
        erro: 'Este telefone está bloqueado. Entre em contato com a barbearia.'
      };
    }

    return { ok: true, usuarioId: existente.id };
  }

  const telefone = normalizarTelefone(visitante.telefone);

  if (!telefone) {
    return { ok: false, erro: 'Informe um telefone válido.' };
  }

  try {
    const criado = await prisma.usuario.create({
      data: {
        nome: visitante.nome,
        telefone,
        whatsapp: telefone,
        // `email` e `senha` são opcionais no schema exatamente para este caso:
        // o visitante existe como cliente sem nunca ter criado uma conta.
        email: visitante.email ?? null,
        role: USER_ROLES.CLIENTE
      },
      select: { id: true }
    });

    return { ok: true, usuarioId: criado.id };
  } catch (erro) {
    // `email` é único: um endereço já cadastrado cai aqui.
    logger.error('Falha ao criar cliente visitante', { erro });

    return {
      ok: false,
      erro: 'Este email já está cadastrado. Entre na sua conta para agendar.'
    };
  }
}

export async function criarAgendamentoPublico(
  entrada: EntradaAgendamentoPublico
): Promise<ResultadoAgendamento> {
  const parsed = entradaSchema.safeParse(entrada);

  if (!parsed.success) {
    return {
      ok: false,
      erro: parsed.error.issues[0]?.message ?? 'Dados do agendamento inválidos.'
    };
  }

  const dados = parsed.data;
  const inicio = new Date(dados.data);

  if (Number.isNaN(inicio.getTime())) {
    return { ok: false, erro: 'Escolha um horário válido.' };
  }

  const ip = ipDosHeaders(await headers());
  const limite = await verificarRateLimit(
    REGRAS.agendamentoPublico,
    `ip:${ip}`
  );

  if (!limite.permitido) {
    return {
      ok: false,
      erro: 'Muitos agendamentos em pouco tempo. Aguarde alguns minutos.'
    };
  }

  const config = await getConfiguracaoAgendamento();
  const qualquer = dados.funcionarioId === QUALQUER_PROFISSIONAL;

  if (qualquer && !config.permitirQualquerProfissional) {
    return { ok: false, erro: 'Escolha um profissional para continuar.' };
  }

  const cliente = await resolverCliente(
    dados.visitante,
    config.permitirAgendamentoSemLogin
  );

  if (!cliente.ok) {
    return { ok: false, erro: cliente.erro };
  }

  const candidatos = await candidatosParaServico(
    dados.servicoId,
    qualquer ? undefined : dados.funcionarioId
  );

  if (candidatos.length === 0) {
    return {
      ok: false,
      erro: 'Nenhum profissional disponível para este serviço.'
    };
  }

  let ultimoErro = 'Este horário não está mais disponível.';

  for (const funcionarioId of candidatos) {
    try {
      const agendamento = await gravar({
        funcionarioId,
        servicoId: dados.servicoId,
        usuarioId: cliente.usuarioId,
        inicio,
        observacao: dados.observacao,
        confirmacaoAutomatica: config.confirmacaoAutomatica
      });

      await registrarAuditoria({
        usuarioId: cliente.usuarioId,
        acao: 'agendamento.criado',
        entidade: 'Agendamento',
        entidadeId: agendamento.id,
        detalhes: {
          origem: 'fluxo-publico',
          escolhaAutomatica: qualquer,
          visitante: Boolean(dados.visitante)
        },
        ip
      });

      await aposCriarAgendamento(agendamento.id);

      revalidatePath('/');
      revalidatePath('/agendamentos');
      revalidatePath('/admin/dashboard/agendamento');

      return { ok: true, id: agendamento.id };
    } catch (erro) {
      // Erros de domínio (`Error` puro) descrevem por que *este* profissional
      // não serve; com "qualquer", ainda vale tentar o próximo.
      if (erro instanceof Error && erro.name === 'Error') {
        ultimoErro = erro.message;
        continue;
      }

      logger.error('Falha inesperada ao criar agendamento público', {
        funcionarioId,
        erro
      });

      return { ok: false, erro: ERRO_GENERICO };
    }
  }

  return { ok: false, erro: ultimoErro };
}

async function gravar(params: {
  funcionarioId: string;
  servicoId: string;
  usuarioId: string;
  inicio: Date;
  observacao?: string;
  confirmacaoAutomatica: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    const agendamentoData = await buildAgendamentoData(
      {
        funcionarioId: params.funcionarioId,
        servicoId: params.servicoId,
        usuarioId: params.usuarioId,
        data: params.inicio,
        origem: AgendamentoOrigem.CLIENTE,
        observacao: params.observacao ?? null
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
        duracaoMinutos: agendamentoData.duracaoMinutos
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
        ...(params.confirmacaoAutomatica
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
}
