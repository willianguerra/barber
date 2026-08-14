import { addMinutes, startOfDay } from 'date-fns';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import type { Intervalo } from '@/lib/disponibilidade';
import { obterAccessTokenValido } from './client';

/**
 * Consulta free/busy do Google Agenda.
 *
 * Compromissos particulares do profissional bloqueiam o horário, mas **não**
 * viram agendamentos internos — o sistema continua sendo a fonte da verdade
 * dos atendimentos. Se o Google estiver fora do ar, devolvemos lista vazia: a
 * barbearia continua vendendo horários (podendo gerar um conflito raro) em vez
 * de a agenda inteira ficar indisponível.
 */
export async function ocupacoesDoGoogle({
  funcionarioId,
  dia
}: {
  funcionarioId: string;
  dia: Date;
}): Promise<Intervalo[]> {
  const conexao = await prisma.integracaoGoogleCalendar.findUnique({
    where: { funcionarioId }
  });

  if (!conexao?.ativo) {
    return [];
  }

  try {
    const accessToken = await obterAccessTokenValido(conexao);

    if (!accessToken) {
      return [];
    }

    const inicio = startOfDay(dia);
    const fim = addMinutes(inicio, 24 * 60);

    const resposta = await fetch(
      'https://www.googleapis.com/calendar/v3/freeBusy',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timeMin: inicio.toISOString(),
          timeMax: fim.toISOString(),
          items: [{ id: conexao.calendarId }]
        }),
        cache: 'no-store'
      }
    );

    if (!resposta.ok) {
      logger.warn('Google free/busy respondeu com erro', {
        integration: 'google-calendar',
        funcionarioId,
        status: resposta.status
      });
      return [];
    }

    const corpo = (await resposta.json()) as {
      calendars?: Record<string, { busy?: { start: string; end: string }[] }>;
    };

    const ocupados = corpo.calendars?.[conexao.calendarId]?.busy ?? [];

    return ocupados.map((periodo) => ({
      inicio: new Date(periodo.start),
      fim: new Date(periodo.end)
    }));
  } catch (erro) {
    logger.error('Falha ao consultar free/busy do Google', {
      integration: 'google-calendar',
      funcionarioId,
      erro
    });
    return [];
  }
}
