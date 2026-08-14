import { SyncStatus } from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { getConfiguracaoEmpresa } from '@/lib/configuracao';
import { obterAccessTokenValido } from './client';

/**
 * Sincronização de agendamentos com o Google Agenda.
 *
 * Regra que orienta tudo aqui: **o agendamento interno nunca falha por causa do
 * Google**. Toda função abaixo é chamada depois que a transação principal já
 * commitou; o que dá errado vira `googleSyncStatus = FAILED` com o motivo
 * gravado, e o cron (ou o botão "tentar novamente" na agenda) reprocessa.
 */

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

type AgendamentoParaSync = {
  id: string;
  funcionarioId: string;
  data: Date;
  fim: Date;
  observacao: string | null;
  valor: unknown;
  googleEventId: string | null;
  googleCalendarId: string | null;
  usuario: { nome: string; telefone: string | null; email: string | null };
  servico: { nome: string };
};

function corpoDoEvento(
  agendamento: AgendamentoParaSync,
  timezone: string,
  moeda: string
) {
  const valor = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: moeda
  }).format(Number(agendamento.valor));

  const descricao = [
    `Cliente: ${agendamento.usuario.nome}`,
    agendamento.usuario.telefone
      ? `Telefone: ${agendamento.usuario.telefone}`
      : null,
    agendamento.usuario.email ? `Email: ${agendamento.usuario.email}` : null,
    `Serviço: ${agendamento.servico.nome}`,
    `Valor: ${valor}`,
    agendamento.observacao ? `Observação: ${agendamento.observacao}` : null,
    '',
    `ID do agendamento: ${agendamento.id}`
  ]
    .filter(Boolean)
    .join('\n');

  return {
    summary: `${agendamento.servico.nome} - ${agendamento.usuario.nome}`,
    description: descricao,
    start: {
      dateTime: agendamento.data.toISOString(),
      timeZone: timezone
    },
    end: {
      dateTime: agendamento.fim.toISOString(),
      timeZone: timezone
    }
  };
}

async function marcarFalha(agendamentoId: string, motivo: string) {
  await prisma.agendamento.update({
    where: { id: agendamentoId },
    data: {
      googleSyncStatus: SyncStatus.FAILED,
      googleSyncErro: motivo,
      googleSyncTentativas: { increment: 1 },
      googleSyncEm: new Date()
    }
  });
}

/**
 * Cria (ou atualiza, se já houver `googleEventId`) o evento do agendamento na
 * agenda do profissional.
 */
export async function sincronizarAgendamento(
  agendamentoId: string
): Promise<boolean> {
  const agendamento = await prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    include: {
      usuario: { select: { nome: true, telefone: true, email: true } },
      servico: { select: { nome: true } }
    }
  });

  if (!agendamento) {
    return false;
  }

  const conexao = await prisma.integracaoGoogleCalendar.findUnique({
    where: { funcionarioId: agendamento.funcionarioId }
  });

  if (!conexao?.ativo) {
    // Profissional sem agenda conectada: não há o que sincronizar, e isso não
    // é erro.
    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: { googleSyncStatus: SyncStatus.NAO_APLICAVEL, googleSyncErro: null }
    });
    return true;
  }

  const accessToken = await obterAccessTokenValido(conexao);

  if (!accessToken) {
    await marcarFalha(agendamentoId, 'Não foi possível autenticar no Google.');
    return false;
  }

  const empresa = await getConfiguracaoEmpresa();
  const corpo = corpoDoEvento(agendamento, empresa.timezone, empresa.moeda);

  // Se o profissional mudou, o evento vive na agenda antiga: apaga lá antes.
  const trocouDeAgenda =
    agendamento.googleEventId &&
    agendamento.googleCalendarId &&
    agendamento.googleCalendarId !== conexao.calendarId;

  if (trocouDeAgenda) {
    await removerEventoDoGoogle(agendamentoId);
  }

  const eventoExistente = trocouDeAgenda ? null : agendamento.googleEventId;

  const url = eventoExistente
    ? `${CALENDAR_API}/calendars/${encodeURIComponent(conexao.calendarId)}/events/${encodeURIComponent(eventoExistente)}`
    : `${CALENDAR_API}/calendars/${encodeURIComponent(conexao.calendarId)}/events`;

  try {
    const resposta = await fetch(url, {
      method: eventoExistente ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(corpo),
      cache: 'no-store'
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text();

      logger.error('Google Calendar recusou a sincronização', {
        integration: 'google-calendar',
        appointmentId: agendamentoId,
        status: resposta.status
      });

      // O evento sumiu do lado do Google (apagado à mão): limpa a referência
      // para que a próxima tentativa crie um novo em vez de insistir no PATCH.
      if (resposta.status === 404 && eventoExistente) {
        await prisma.agendamento.update({
          where: { id: agendamentoId },
          data: { googleEventId: null, googleCalendarId: null }
        });
      }

      await marcarFalha(
        agendamentoId,
        `Google respondeu ${resposta.status}. ${detalhe.slice(0, 200)}`
      );
      return false;
    }

    const evento = (await resposta.json()) as { id: string };

    await prisma.$transaction([
      prisma.agendamento.update({
        where: { id: agendamentoId },
        data: {
          googleEventId: evento.id,
          googleCalendarId: conexao.calendarId,
          googleSyncStatus: SyncStatus.SYNCED,
          googleSyncErro: null,
          googleSyncEm: new Date()
        }
      }),
      prisma.integracaoGoogleCalendar.update({
        where: { id: conexao.id },
        data: { ultimaSync: new Date(), ultimoErro: null }
      })
    ]);

    return true;
  } catch (erro) {
    logger.error('Erro de rede ao sincronizar com o Google Calendar', {
      integration: 'google-calendar',
      appointmentId: agendamentoId,
      erro
    });
    await marcarFalha(agendamentoId, 'Falha de rede ao falar com o Google.');
    return false;
  }
}

/** Remove o evento da agenda do profissional (cancelamento). */
export async function removerEventoDoGoogle(
  agendamentoId: string
): Promise<boolean> {
  const agendamento = await prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    select: {
      googleEventId: true,
      googleCalendarId: true,
      funcionarioId: true
    }
  });

  if (!agendamento?.googleEventId || !agendamento.googleCalendarId) {
    return true;
  }

  const conexao = await prisma.integracaoGoogleCalendar.findUnique({
    where: { funcionarioId: agendamento.funcionarioId }
  });

  if (!conexao?.ativo) {
    return true;
  }

  const accessToken = await obterAccessTokenValido(conexao);

  if (!accessToken) {
    await marcarFalha(agendamentoId, 'Não foi possível autenticar no Google.');
    return false;
  }

  try {
    const resposta = await fetch(
      `${CALENDAR_API}/calendars/${encodeURIComponent(agendamento.googleCalendarId)}/events/${encodeURIComponent(agendamento.googleEventId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store'
      }
    );

    // 404/410 = já não existe. O objetivo era esse, então conta como sucesso.
    if (!resposta.ok && ![404, 410].includes(resposta.status)) {
      await marcarFalha(
        agendamentoId,
        `Google respondeu ${resposta.status} ao remover o evento.`
      );
      return false;
    }

    await prisma.agendamento.update({
      where: { id: agendamentoId },
      data: {
        googleEventId: null,
        googleCalendarId: null,
        googleSyncStatus: SyncStatus.NAO_APLICAVEL,
        googleSyncErro: null,
        googleSyncEm: new Date()
      }
    });

    return true;
  } catch (erro) {
    logger.error('Erro de rede ao remover evento do Google Calendar', {
      integration: 'google-calendar',
      appointmentId: agendamentoId,
      erro
    });
    await marcarFalha(agendamentoId, 'Falha de rede ao falar com o Google.');
    return false;
  }
}

/** Reprocessa sincronizações pendentes/falhas — chamado pelo cron. */
export async function reprocessarSincronizacoesPendentes(limite = 20) {
  const pendentes = await prisma.agendamento.findMany({
    where: {
      googleSyncStatus: { in: [SyncStatus.PENDING, SyncStatus.FAILED] },
      googleSyncTentativas: { lt: 5 },
      status: { in: ['PENDENTE', 'CONFIRMADO'] }
    },
    orderBy: { googleSyncEm: 'asc' },
    take: limite,
    select: { id: true }
  });

  let sincronizados = 0;

  for (const agendamento of pendentes) {
    const ok = await sincronizarAgendamento(agendamento.id);
    if (ok) {
      sincronizados += 1;
    }
  }

  return { tentados: pendentes.length, sincronizados };
}
