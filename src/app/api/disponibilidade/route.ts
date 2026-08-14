import { NextResponse } from 'next/server';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import {
  calcularSlotsDisponiveis,
  calcularSlotsQualquerProfissional,
  MENSAGENS_INDISPONIBILIDADE,
  QUALQUER_PROFISSIONAL,
  type Intervalo
} from '@/lib/disponibilidade';
import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { ocupacoesDoGoogle } from '@/lib/google/free-busy';
import {
  ipDaRequisicao,
  REGRAS,
  respostaRateLimit,
  verificarRateLimit
} from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

/**
 * Horários livres para um serviço em uma data.
 *
 * Endpoint público (o cliente consulta antes de se identificar), então: entrada
 * validada por Zod, rate limit por IP e nenhum dado sensível na resposta —
 * apenas a lista de horários.
 *
 * `funcionarioId=qualquer` agrega os horários de todos os profissionais que
 * executam o serviço. A resposta **não** diz quem atende em cada horário: isso
 * é decidido na hora de gravar, e expor a agenda individual de cada
 * profissional a um endpoint anônimo não teria motivo.
 */

const querySchema = z.object({
  funcionarioId: z.union([z.string().uuid(), z.literal(QUALQUER_PROFISSIONAL)]),
  servicoId: z.string().uuid(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD.'),
  ignorarAgendamentoId: z.string().uuid().optional()
});

export async function GET(req: Request) {
  const limite = await verificarRateLimit(
    REGRAS.consultaHorarios,
    ipDaRequisicao(req)
  );

  if (!limite.permitido) {
    return respostaRateLimit(limite);
  }

  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse({
    funcionarioId: searchParams.get('funcionarioId'),
    servicoId: searchParams.get('servicoId'),
    data: searchParams.get('data'),
    ignorarAgendamentoId: searchParams.get('ignorarAgendamentoId') ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Parâmetros inválidos.' },
      { status: 400 }
    );
  }

  const { funcionarioId, servicoId, data, ignorarAgendamentoId } = parsed.data;
  const qualquer = funcionarioId === QUALQUER_PROFISSIONAL;

  try {
    if (qualquer) {
      const config = await getConfiguracaoAgendamento();

      if (!config.permitirQualquerProfissional) {
        return NextResponse.json(
          { error: 'É preciso escolher um profissional.' },
          { status: 400 }
        );
      }
    }

    const servico = await prisma.servico.findFirst({
      where: {
        id: servicoId,
        ativo: true,
        ...(qualquer
          ? { funcionarios: { some: { ativo: true } } }
          : { funcionarios: { some: { id: funcionarioId, ativo: true } } })
      },
      select: {
        duracao: true,
        intervaloApos: true,
        funcionarios: {
          where: { ativo: true },
          select: { id: true },
          orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
        }
      }
    });

    if (!servico) {
      return NextResponse.json(
        {
          error: qualquer
            ? 'Nenhum profissional disponível para este serviço.'
            : 'Serviço indisponível para este profissional.'
        },
        { status: 404 }
      );
    }

    // `data` vem como AAAA-MM-DD; interpretamos no fuso do servidor, que é o
    // mesmo usado para gravar os agendamentos.
    const [ano, mes, dia] = data.split('-').map(Number);
    const diaAlvo = new Date(ano, mes - 1, dia);

    if (qualquer) {
      const ids = servico.funcionarios.map((funcionario) => funcionario.id);

      const ocupacoesPorFuncionario: Record<string, Intervalo[]> = {};

      await Promise.all(
        ids.map(async (id) => {
          ocupacoesPorFuncionario[id] = await ocupacoesDoGoogle({
            funcionarioId: id,
            dia: diaAlvo
          });
        })
      );

      const resultado = await calcularSlotsQualquerProfissional({
        funcionarioIds: ids,
        duracaoMinutos: servico.duracao,
        intervaloAposMinutos: servico.intervaloApos,
        dia: diaAlvo,
        ocupacoesExternasPorFuncionario: ocupacoesPorFuncionario
      });

      return NextResponse.json({
        slots: resultado.slots,
        mensagem: resultado.motivo
          ? MENSAGENS_INDISPONIBILIDADE[resultado.motivo]
          : null
      });
    }

    const ocupacoesExternas = await ocupacoesDoGoogle({
      funcionarioId,
      dia: diaAlvo
    });

    const resultado = await calcularSlotsDisponiveis({
      funcionarioId,
      duracaoMinutos: servico.duracao,
      intervaloAposMinutos: servico.intervaloApos,
      dia: diaAlvo,
      ocupacoesExternas,
      ignorarAgendamentoId
    });

    return NextResponse.json({
      slots: resultado.slots,
      mensagem: resultado.motivo
        ? MENSAGENS_INDISPONIBILIDADE[resultado.motivo]
        : null
    });
  } catch (erro) {
    logger.error('Falha ao calcular disponibilidade', {
      funcionarioId,
      erro
    });
    return NextResponse.json(
      { error: 'Não foi possível carregar os horários. Tente novamente.' },
      { status: 500 }
    );
  }
}
