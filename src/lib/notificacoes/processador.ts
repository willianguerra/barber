import {
  NotificationCanal,
  NotificationEvento,
  NotificationStatus
} from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { getConfiguracaoEmpresa } from '@/lib/configuracao';
import { obterEmailProvider } from '@/lib/email/provider';
import {
  emailAgendamentoCancelado,
  emailAgendamentoConfirmado,
  emailAgendamentoCriado,
  emailAgendamentoReagendado,
  emailLembrete,
  emailPedidoAvaliacao,
  type DadosAgendamentoEmail,
  type EmailMontado
} from '@/lib/email/templates';
import {
  enviarTemplateWhatsApp,
  TEMPLATES_WHATSAPP
} from '@/lib/whatsapp/client';
import { MAX_TENTATIVAS, proximaTentativaApos } from './eventos';

/**
 * Processador da fila de notificações, chamado pelo cron.
 *
 * Duas garantias importam aqui:
 *
 * 1. **Nenhum job é processado duas vezes em paralelo.** A reivindicação usa um
 *    `updateMany` condicional (`status = PENDING` → `PROCESSING`): o Postgres
 *    resolve a corrida, e só quem alterou a linha processa. Duas execuções
 *    simultâneas do cron não geram mensagem duplicada.
 * 2. **Falha temporária tenta de novo; falha permanente não.** Template
 *    inexistente ou email inválido não melhoram com retentativa — vão direto
 *    para FAILED em vez de queimar as 5 tentativas.
 */

export type ResultadoProcessamento = {
  processados: number;
  enviados: number;
  falhas: number;
};

type PayloadNotificacao = {
  clienteNome?: string;
  servico?: string;
  profissional?: string;
  data?: string;
  duracaoMinutos?: number;
  valor?: number;
  observacao?: string | null;
  linkGerenciar?: string | null;
};

function dadosDoPayload(payload: unknown): DadosAgendamentoEmail | null {
  const dados = payload as PayloadNotificacao | null;

  if (!dados?.data || !dados.servico || !dados.profissional) {
    return null;
  }

  const data = new Date(dados.data);

  if (Number.isNaN(data.getTime())) {
    return null;
  }

  return {
    clienteNome: dados.clienteNome ?? 'cliente',
    servico: dados.servico,
    profissional: dados.profissional,
    data,
    duracaoMinutos: dados.duracaoMinutos ?? 0,
    valor: dados.valor ?? 0,
    observacao: dados.observacao ?? null,
    linkGerenciar: dados.linkGerenciar ?? null
  };
}

async function montarEmail(
  evento: NotificationEvento,
  dados: DadosAgendamentoEmail
): Promise<EmailMontado | null> {
  const empresa = await getConfiguracaoEmpresa();

  switch (evento) {
    case NotificationEvento.AGENDAMENTO_CRIADO:
      return emailAgendamentoCriado(dados, empresa);
    case NotificationEvento.AGENDAMENTO_CONFIRMADO:
    case NotificationEvento.AGENDAMENTO_CONCLUIDO:
      return emailAgendamentoConfirmado(dados, empresa);
    case NotificationEvento.AGENDAMENTO_REAGENDADO:
      return emailAgendamentoReagendado(dados, empresa);
    case NotificationEvento.AGENDAMENTO_CANCELADO:
      return emailAgendamentoCancelado(dados, empresa);
    case NotificationEvento.LEMBRETE_24H:
      return emailLembrete(dados, empresa, 24);
    case NotificationEvento.LEMBRETE_2H:
      return emailLembrete(dados, empresa, 2);
    case NotificationEvento.PEDIDO_AVALIACAO:
      return emailPedidoAvaliacao(dados, empresa);
    default:
      return null;
  }
}

type ResultadoEnvio =
  | { ok: true; messageId: string | null }
  | { ok: false; erro: string; permanente: boolean };

async function entregar(job: {
  id: string;
  canal: NotificationCanal;
  evento: NotificationEvento;
  destinatario: string;
  payload: unknown;
}): Promise<ResultadoEnvio> {
  const dados = dadosDoPayload(job.payload);

  if (!dados) {
    return {
      ok: false,
      erro: 'Payload da notificação incompleto.',
      permanente: true
    };
  }

  if (job.canal === NotificationCanal.EMAIL) {
    const email = await montarEmail(job.evento, dados);

    if (!email) {
      return {
        ok: false,
        erro: `Sem template de email para ${job.evento}.`,
        permanente: true
      };
    }

    return obterEmailProvider().enviar({
      para: job.destinatario,
      assunto: email.assunto,
      html: email.html,
      texto: email.texto
    });
  }

  const empresa = await getConfiguracaoEmpresa();

  return enviarTemplateWhatsApp({
    para: job.destinatario,
    template: TEMPLATES_WHATSAPP[job.evento],
    parametros: [
      { type: 'text', text: dados.clienteNome },
      { type: 'text', text: dados.servico },
      {
        type: 'text',
        text: dados.data.toLocaleString('pt-BR', {
          dateStyle: 'short',
          timeStyle: 'short',
          timeZone: empresa.timezone
        })
      },
      { type: 'text', text: dados.profissional }
    ]
  });
}

export async function processarFilaNotificacoes(
  limite = 25
): Promise<ResultadoProcessamento> {
  const agora = new Date();

  const candidatos = await prisma.notificationJob.findMany({
    where: {
      status: NotificationStatus.PENDING,
      proximaTentativa: { lte: agora }
    },
    orderBy: { proximaTentativa: 'asc' },
    take: limite,
    select: { id: true }
  });

  let enviados = 0;
  let falhas = 0;
  let processados = 0;

  for (const candidato of candidatos) {
    // Reivindicação atômica: só quem conseguir mudar PENDING → PROCESSING
    // segue adiante. Outra execução do cron simplesmente não pega este job.
    const reivindicado = await prisma.notificationJob.updateMany({
      where: { id: candidato.id, status: NotificationStatus.PENDING },
      data: { status: NotificationStatus.PROCESSING }
    });

    if (reivindicado.count === 0) {
      continue;
    }

    const job = await prisma.notificationJob.findUnique({
      where: { id: candidato.id }
    });

    if (!job) {
      continue;
    }

    processados += 1;

    const resultado = await entregar({
      id: job.id,
      canal: job.canal,
      evento: job.evento,
      destinatario: job.destinatario,
      payload: job.payload
    });

    if (resultado.ok) {
      enviados += 1;

      await prisma.$transaction([
        prisma.notificationJob.update({
          where: { id: job.id },
          data: {
            status: NotificationStatus.SENT,
            processadoEm: new Date(),
            tentativas: { increment: 1 },
            erro: null
          }
        }),
        prisma.notificationLog.create({
          data: {
            jobId: job.id,
            canal: job.canal,
            sucesso: true,
            messageId: resultado.messageId
          }
        })
      ]);

      continue;
    }

    falhas += 1;

    const tentativas = job.tentativas + 1;
    const desistir = resultado.permanente || tentativas >= MAX_TENTATIVAS;

    await prisma.$transaction([
      prisma.notificationJob.update({
        where: { id: job.id },
        data: {
          status: desistir
            ? NotificationStatus.FAILED
            : NotificationStatus.PENDING,
          tentativas,
          erro: resultado.erro,
          proximaTentativa: desistir
            ? job.proximaTentativa
            : proximaTentativaApos(tentativas),
          processadoEm: desistir ? new Date() : null
        }
      }),
      prisma.notificationLog.create({
        data: {
          jobId: job.id,
          canal: job.canal,
          sucesso: false,
          detalhe: resultado.erro
        }
      })
    ]);

    logger.warn('Falha ao entregar notificação', {
      jobId: job.id,
      canal: job.canal,
      evento: job.evento,
      tentativas,
      desistiu: desistir
    });
  }

  return { processados, enviados, falhas };
}
