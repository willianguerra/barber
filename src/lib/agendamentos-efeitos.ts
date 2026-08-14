import { addDays } from 'date-fns';
import {
  NotificationCanal,
  NotificationEvento,
  SyncStatus,
  type Prisma
} from '@prisma/client';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { gerarToken, hashToken } from '@/lib/crypto';
import {
  agendarLembretes,
  cancelarNotificacoesPendentes,
  enfileirarNotificacao
} from '@/lib/notificacoes/eventos';
import {
  removerEventoDoGoogle,
  sincronizarAgendamento
} from '@/lib/google/sync';

/**
 * Efeitos colaterais de um agendamento: link seguro, notificações e Google.
 *
 * Tudo aqui roda **depois** que a transação principal commitou, e nada aqui
 * pode derrubar o agendamento. Se o Google estiver fora ou o email falhar, o
 * horário continua marcado — o erro vira job pendente e o cron reprocessa. É a
 * diferença entre "a barbearia perdeu a venda" e "a confirmação chega dois
 * minutos depois".
 */

const VALIDADE_TOKEN_DIAS = 90;

/**
 * Gera o token que dá ao cliente acesso ao próprio agendamento sem login.
 *
 * Guardamos apenas o hash: vazar o banco não revela os links. E como o token é
 * exigido, conhecer `/agendamento/{uuid}` não basta para ver nem cancelar nada.
 */
export async function criarTokenAgendamento(
  agendamentoId: string,
  acao: 'GERENCIAR' | 'AVALIAR' = 'GERENCIAR',
  db: typeof prisma | Prisma.TransactionClient = prisma
): Promise<string> {
  const token = gerarToken(32);

  await db.tokenAgendamento.create({
    data: {
      agendamentoId,
      tokenHash: hashToken(token),
      acao,
      expiraEm: addDays(new Date(), VALIDADE_TOKEN_DIAS)
    }
  });

  return token;
}

function urlBase() {
  return (
    process.env.NEXTAUTH_URL?.replace(/\/$/, '') ?? 'http://localhost:3000'
  );
}

type AgendamentoCompleto = Prisma.AgendamentoGetPayload<{
  include: {
    usuario: {
      select: { nome: true; email: true; telefone: true; whatsapp: true };
    };
    funcionario: { select: { nome: true } };
    servico: { select: { nome: true } };
  };
}>;

async function carregar(agendamentoId: string) {
  return prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    include: {
      usuario: {
        select: { nome: true, email: true, telefone: true, whatsapp: true }
      },
      funcionario: { select: { nome: true } },
      servico: { select: { nome: true } }
    }
  });
}

function destinatarios(agendamento: AgendamentoCompleto) {
  const lista: { canal: NotificationCanal; destinatario: string }[] = [];

  if (agendamento.usuario.email) {
    lista.push({
      canal: NotificationCanal.EMAIL,
      destinatario: agendamento.usuario.email
    });
  }

  const telefone = agendamento.usuario.whatsapp ?? agendamento.usuario.telefone;

  if (telefone) {
    lista.push({
      canal: NotificationCanal.WHATSAPP,
      destinatario: telefone
    });
  }

  return lista;
}

function montarPayload(
  agendamento: AgendamentoCompleto,
  linkGerenciar: string | null
): Prisma.InputJsonValue {
  return {
    clienteNome: agendamento.usuario.nome,
    servico: agendamento.servico.nome,
    profissional: agendamento.funcionario.nome,
    data: agendamento.data.toISOString(),
    duracaoMinutos: agendamento.duracaoMinutos,
    valor: Number(agendamento.valor),
    observacao: agendamento.observacao,
    linkGerenciar
  };
}

/**
 * Chamado depois de criar um agendamento: enfileira o aviso, agenda os
 * lembretes e sincroniza com o Google.
 */
export async function aposCriarAgendamento(agendamentoId: string) {
  try {
    const agendamento = await carregar(agendamentoId);

    if (!agendamento) {
      return;
    }

    const token = await criarTokenAgendamento(agendamentoId);
    const link = `${urlBase()}/agendamento/${agendamentoId}?token=${token}`;
    const payload = montarPayload(agendamento, link);
    const canais = destinatarios(agendamento);

    await enfileirarNotificacao({
      agendamentoId,
      evento:
        agendamento.status === 'CONFIRMADO'
          ? NotificationEvento.AGENDAMENTO_CONFIRMADO
          : NotificationEvento.AGENDAMENTO_CRIADO,
      destinatarios: canais,
      payload
    });

    await agendarLembretes({
      agendamentoId,
      dataAgendamento: agendamento.data,
      destinatarios: canais,
      payload
    });

    await marcarParaSincronizar(agendamentoId);
    await sincronizarAgendamento(agendamentoId);
  } catch (erro) {
    // Nunca propaga: o agendamento já está gravado e é o que importa.
    logger.error('Falha nos efeitos pós-criação do agendamento', {
      appointmentId: agendamentoId,
      erro
    });
  }
}

/** Chamado depois de reagendar: refaz lembretes e atualiza o Google. */
export async function aposReagendarAgendamento(agendamentoId: string) {
  try {
    const agendamento = await carregar(agendamentoId);

    if (!agendamento) {
      return;
    }

    // Os lembretes antigos apontam para o horário anterior — cancelar antes de
    // criar os novos evita o cliente receber "seu horário é amanhã" da data
    // errada.
    await cancelarNotificacoesPendentes(agendamentoId, [
      NotificationEvento.LEMBRETE_24H,
      NotificationEvento.LEMBRETE_2H
    ]);

    const token = await criarTokenAgendamento(agendamentoId);
    const link = `${urlBase()}/agendamento/${agendamentoId}?token=${token}`;
    const payload = montarPayload(agendamento, link);
    const canais = destinatarios(agendamento);

    await enfileirarNotificacao({
      agendamentoId,
      evento: NotificationEvento.AGENDAMENTO_REAGENDADO,
      destinatarios: canais,
      payload,
      discriminador: agendamento.data.toISOString()
    });

    await agendarLembretes({
      agendamentoId,
      dataAgendamento: agendamento.data,
      destinatarios: canais,
      payload
    });

    await marcarParaSincronizar(agendamentoId);
    await sincronizarAgendamento(agendamentoId);
  } catch (erro) {
    logger.error('Falha nos efeitos pós-reagendamento', {
      appointmentId: agendamentoId,
      erro
    });
  }
}

/** Chamado depois de cancelar: avisa o cliente e limpa a agenda do Google. */
export async function aposCancelarAgendamento(agendamentoId: string) {
  try {
    const agendamento = await carregar(agendamentoId);

    if (!agendamento) {
      return;
    }

    await cancelarNotificacoesPendentes(agendamentoId, [
      NotificationEvento.LEMBRETE_24H,
      NotificationEvento.LEMBRETE_2H,
      NotificationEvento.PEDIDO_AVALIACAO
    ]);

    await enfileirarNotificacao({
      agendamentoId,
      evento: NotificationEvento.AGENDAMENTO_CANCELADO,
      destinatarios: destinatarios(agendamento),
      payload: montarPayload(agendamento, null)
    });

    await removerEventoDoGoogle(agendamentoId);
  } catch (erro) {
    logger.error('Falha nos efeitos pós-cancelamento', {
      appointmentId: agendamentoId,
      erro
    });
  }
}

/** Chamado ao concluir o atendimento: dispara o convite para avaliação. */
export async function aposConcluirAgendamento(agendamentoId: string) {
  try {
    const agendamento = await carregar(agendamentoId);

    if (!agendamento) {
      return;
    }

    const token = await criarTokenAgendamento(agendamentoId, 'AVALIAR');
    const link = `${urlBase()}/agendamento/${agendamentoId}/avaliar?token=${token}`;

    await enfileirarNotificacao({
      agendamentoId,
      evento: NotificationEvento.PEDIDO_AVALIACAO,
      destinatarios: destinatarios(agendamento),
      payload: montarPayload(agendamento, link)
    });
  } catch (erro) {
    logger.error('Falha nos efeitos pós-conclusão', {
      appointmentId: agendamentoId,
      erro
    });
  }
}

/**
 * Marca o agendamento como pendente de sincronização — só quando o
 * profissional tem agenda conectada, para não encher a fila do cron com
 * registros que nunca terão o que sincronizar.
 */
async function marcarParaSincronizar(agendamentoId: string) {
  const agendamento = await prisma.agendamento.findUnique({
    where: { id: agendamentoId },
    select: { funcionarioId: true }
  });

  if (!agendamento) {
    return;
  }

  const conexao = await prisma.integracaoGoogleCalendar.findUnique({
    where: { funcionarioId: agendamento.funcionarioId },
    select: { ativo: true }
  });

  await prisma.agendamento.update({
    where: { id: agendamentoId },
    data: {
      googleSyncStatus: conexao?.ativo
        ? SyncStatus.PENDING
        : SyncStatus.NAO_APLICAVEL
    }
  });
}
