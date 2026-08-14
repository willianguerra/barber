import { addMinutes, subHours } from 'date-fns';
import {
  NotificationCanal,
  NotificationEvento,
  NotificationStatus,
  Prisma
} from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';

/**
 * Enfileiramento de notificações (padrão outbox).
 *
 * Criar um agendamento **não** dispara email, WhatsApp e Google de forma
 * síncrona: se um provedor estiver lento ou fora do ar, o cliente ficaria
 * esperando — ou pior, a transação falharia e o horário se perderia. Em vez
 * disso gravamos jobs, e o cron entrega.
 *
 * A idempotência vem de `chaveUnica`: `evento:canal:agendamentoId` (mais o
 * horário, quando ele importa). Um `createMany` com `skipDuplicates` significa
 * que reprocessar o mesmo evento não gera mensagem repetida para o cliente.
 */

type DbClient = typeof prisma | Prisma.TransactionClient;

export type DadosNotificacao = {
  agendamentoId: string;
  evento: NotificationEvento;
  /** Email ou telefone conforme o canal; resolvido na hora de enfileirar. */
  destinatarios: { canal: NotificationCanal; destinatario: string }[];
  payload: Prisma.InputJsonValue;
  /** Quando processar. Ausente = assim que o cron rodar. */
  agendarPara?: Date;
  /** Entra na chave única — usado para invalidar lembretes ao reagendar. */
  discriminador?: string;
};

export function chaveDoJob(
  evento: NotificationEvento,
  canal: NotificationCanal,
  agendamentoId: string,
  discriminador?: string
) {
  return [evento, canal, agendamentoId, discriminador]
    .filter(Boolean)
    .join(':');
}

/**
 * Lê as preferências de Configurações → Notificações e devolve os canais
 * ligados para um evento. Canal desligado nunca vira job.
 */
export async function canaisAtivos(
  evento: NotificationEvento,
  db: DbClient = prisma
): Promise<NotificationCanal[]> {
  const preferencias = await db.configuracaoNotificacao.findMany({
    where: { evento, ativo: true },
    select: { canal: true }
  });

  return preferencias.map((preferencia) => preferencia.canal);
}

export async function enfileirarNotificacao(
  dados: DadosNotificacao,
  db: DbClient = prisma
): Promise<number> {
  const ativos = await canaisAtivos(dados.evento, db);

  const jobs = dados.destinatarios
    .filter(({ canal, destinatario }) => ativos.includes(canal) && destinatario)
    .map(({ canal, destinatario }) => ({
      agendamentoId: dados.agendamentoId,
      evento: dados.evento,
      canal,
      destinatario,
      payload: dados.payload,
      status: NotificationStatus.PENDING,
      proximaTentativa: dados.agendarPara ?? new Date(),
      chaveUnica: chaveDoJob(
        dados.evento,
        canal,
        dados.agendamentoId,
        dados.discriminador
      )
    }));

  if (jobs.length === 0) {
    return 0;
  }

  const resultado = await db.notificationJob.createMany({
    data: jobs,
    skipDuplicates: true
  });

  logger.info('Notificações enfileiradas', {
    appointmentId: dados.agendamentoId,
    evento: dados.evento,
    criados: resultado.count
  });

  return resultado.count;
}

/**
 * Agenda os dois lembretes de um agendamento.
 *
 * Lembrete cujo horário já passou não é criado — enfileirar um lembrete de 24 h
 * para um agendamento marcado daqui a 3 h só geraria uma mensagem atrasada e
 * confusa.
 */
export async function agendarLembretes(
  params: {
    agendamentoId: string;
    dataAgendamento: Date;
    destinatarios: { canal: NotificationCanal; destinatario: string }[];
    payload: Prisma.InputJsonValue;
  },
  db: DbClient = prisma
) {
  const agora = new Date();

  const lembretes = [
    {
      evento: NotificationEvento.LEMBRETE_24H,
      quando: subHours(params.dataAgendamento, 24)
    },
    {
      evento: NotificationEvento.LEMBRETE_2H,
      quando: subHours(params.dataAgendamento, 2)
    }
  ];

  for (const lembrete of lembretes) {
    if (lembrete.quando <= agora) {
      continue;
    }

    await enfileirarNotificacao(
      {
        agendamentoId: params.agendamentoId,
        evento: lembrete.evento,
        destinatarios: params.destinatarios,
        payload: params.payload,
        agendarPara: lembrete.quando,
        // O horário entra na chave: ao reagendar, os lembretes antigos são
        // cancelados e estes nascem como jobs novos, sem colidir.
        discriminador: params.dataAgendamento.toISOString()
      },
      db
    );
  }
}

/**
 * Cancela jobs ainda não enviados de um agendamento.
 *
 * Chamado ao cancelar ou reagendar: sem isso, o cliente que desmarcou receberia
 * o lembrete de 2 h assim mesmo.
 */
export async function cancelarNotificacoesPendentes(
  agendamentoId: string,
  eventos?: NotificationEvento[],
  db: DbClient = prisma
) {
  const resultado = await db.notificationJob.updateMany({
    where: {
      agendamentoId,
      status: { in: [NotificationStatus.PENDING] },
      ...(eventos ? { evento: { in: eventos } } : {})
    },
    data: {
      status: NotificationStatus.CANCELADO,
      processadoEm: new Date()
    }
  });

  return resultado.count;
}

/** Backoff exponencial com teto: 5 min, 15, 45, 135, até 6 h. */
export function proximaTentativaApos(tentativas: number): Date {
  const minutos = Math.min(5 * Math.pow(3, tentativas), 360);
  return addMinutes(new Date(), minutos);
}

export const MAX_TENTATIVAS = 5;
