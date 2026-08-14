import type { Prisma } from '@prisma/client';

import prisma from '@/lib/prisma';
import { USER_ROLES } from '@/lib/roles';
import { normalizarTelefone } from './schemas';

export type FiltroClientes = {
  busca?: string;
  status?: 'todos' | 'ativos' | 'inativos';
  pagina?: number;
  porPagina?: number;
};

export type ClienteResumo = {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
  foto: string | null;
  ativo: boolean;
  totalAtendimentos: number;
  totalGasto: number;
  ultimoAtendimento: string | null;
  proximoAtendimento: string | null;
};

const POR_PAGINA_PADRAO = 20;

export async function listarClientes(filtro: FiltroClientes) {
  const pagina = Math.max(1, filtro.pagina ?? 1);
  const porPagina = Math.min(100, filtro.porPagina ?? POR_PAGINA_PADRAO);
  const busca = filtro.busca?.trim();

  const where: Prisma.UsuarioWhereInput = {
    role: USER_ROLES.CLIENTE,
    ...(filtro.status === 'ativos'
      ? { ativo: true }
      : filtro.status === 'inativos'
        ? { ativo: false }
        : {}),
    ...(busca
      ? {
          OR: [
            { nome: { contains: busca, mode: 'insensitive' } },
            { email: { contains: busca, mode: 'insensitive' } },
            { telefone: { contains: busca } },
            { whatsapp: { contains: busca } }
          ]
        }
      : {})
  };

  const [total, clientes] = await Promise.all([
    prisma.usuario.count({ where }),
    prisma.usuario.findMany({
      where,
      orderBy: { nome: 'asc' },
      skip: (pagina - 1) * porPagina,
      take: porPagina,
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        whatsapp: true,
        foto: true,
        ativo: true
      }
    })
  ]);

  if (clientes.length === 0) {
    return { clientes: [] as ClienteResumo[], total, pagina, porPagina };
  }

  const ids = clientes.map((cliente) => cliente.id);
  const agora = new Date();

  // Três agregações para a página inteira, em vez de uma consulta por linha —
  // é o que evita o N+1 conforme a base de clientes cresce.
  const [estatisticas, ultimos, proximos] = await Promise.all([
    prisma.agendamento.groupBy({
      by: ['usuarioId'],
      where: { usuarioId: { in: ids }, status: 'CONCLUIDO' },
      _count: { _all: true },
      _sum: { valor: true }
    }),
    prisma.agendamento.groupBy({
      by: ['usuarioId'],
      where: {
        usuarioId: { in: ids },
        status: 'CONCLUIDO',
        data: { lt: agora }
      },
      _max: { data: true }
    }),
    prisma.agendamento.groupBy({
      by: ['usuarioId'],
      where: {
        usuarioId: { in: ids },
        status: { in: ['PENDENTE', 'CONFIRMADO'] },
        data: { gte: agora }
      },
      _min: { data: true }
    })
  ]);

  const mapaEstatisticas = new Map(
    estatisticas.map((item) => [item.usuarioId, item])
  );
  const mapaUltimo = new Map(ultimos.map((item) => [item.usuarioId, item]));
  const mapaProximo = new Map(proximos.map((item) => [item.usuarioId, item]));

  return {
    clientes: clientes.map((cliente): ClienteResumo => {
      const estatistica = mapaEstatisticas.get(cliente.id);

      return {
        ...cliente,
        totalAtendimentos: estatistica?._count._all ?? 0,
        totalGasto: Number(estatistica?._sum.valor ?? 0),
        ultimoAtendimento:
          mapaUltimo.get(cliente.id)?._max.data?.toISOString() ?? null,
        proximoAtendimento:
          mapaProximo.get(cliente.id)?._min.data?.toISOString() ?? null
      };
    }),
    total,
    pagina,
    porPagina
  };
}

/**
 * Procura um cliente existente pelo telefone, comparando só os dígitos.
 *
 * É o que impede o agendamento como visitante de criar um cadastro novo toda
 * vez que a mesma pessoa digita o número em um formato diferente.
 */
export async function encontrarClientePorTelefone(telefone: string) {
  const normalizado = normalizarTelefone(telefone);

  if (!normalizado) {
    return null;
  }

  // Os últimos 8 dígitos identificam a linha; o filtro no banco reduz o
  // conjunto e a comparação exata acontece em memória.
  const sufixo = normalizado.slice(-8);

  const candidatos = await prisma.usuario.findMany({
    where: {
      role: USER_ROLES.CLIENTE,
      OR: [
        { telefone: { contains: sufixo } },
        { whatsapp: { contains: sufixo } }
      ]
    },
    take: 25,
    select: {
      id: true,
      nome: true,
      email: true,
      telefone: true,
      whatsapp: true,
      ativo: true
    }
  });

  return (
    candidatos.find(
      (candidato) =>
        normalizarTelefone(candidato.telefone) === normalizado ||
        normalizarTelefone(candidato.whatsapp) === normalizado
    ) ?? null
  );
}

export async function obterCliente(id: string) {
  const [cliente, agendamentos, estatisticas, cancelamentos, faltas] =
    await Promise.all([
      prisma.usuario.findFirst({
        where: { id, role: USER_ROLES.CLIENTE },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          whatsapp: true,
          foto: true,
          observacoes: true,
          ativo: true,
          criadoEm: true
        }
      }),
      prisma.agendamento.findMany({
        where: { usuarioId: id },
        orderBy: { data: 'desc' },
        take: 50,
        include: {
          servico: { select: { nome: true } },
          funcionario: { select: { nome: true } },
          pagamento: { select: { status: true, metodo: true, valor: true } }
        }
      }),
      prisma.agendamento.aggregate({
        where: { usuarioId: id, status: 'CONCLUIDO' },
        _count: { _all: true },
        _sum: { valor: true },
        _avg: { valor: true },
        _max: { data: true }
      }),
      prisma.agendamento.count({
        where: { usuarioId: id, status: 'CANCELADO' }
      }),
      prisma.agendamento.count({
        where: { usuarioId: id, status: 'NAO_COMPARECEU' }
      })
    ]);

  if (!cliente) {
    return null;
  }

  const proximo = await prisma.agendamento.findFirst({
    where: {
      usuarioId: id,
      status: { in: ['PENDENTE', 'CONFIRMADO'] },
      data: { gte: new Date() }
    },
    orderBy: { data: 'asc' },
    select: { data: true }
  });

  return {
    cliente,
    agendamentos: agendamentos.map((agendamento) => ({
      id: agendamento.id,
      data: agendamento.data.toISOString(),
      status: agendamento.status,
      valor: Number(agendamento.valor),
      servico: agendamento.servico.nome,
      funcionario: agendamento.funcionario.nome,
      pagamento: agendamento.pagamento
        ? {
            status: agendamento.pagamento.status,
            metodo: agendamento.pagamento.metodo,
            valor: Number(agendamento.pagamento.valor)
          }
        : null
    })),
    estatisticas: {
      totalAtendimentos: estatisticas._count._all,
      totalGasto: Number(estatisticas._sum.valor ?? 0),
      ticketMedio: Number(estatisticas._avg.valor ?? 0),
      ultimoAtendimento: estatisticas._max.data?.toISOString() ?? null,
      proximoAtendimento: proximo?.data.toISOString() ?? null,
      cancelamentos,
      faltas
    }
  };
}
