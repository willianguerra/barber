import type {
  AgendamentoItemData,
  ServicoClientData
} from '@/types/client-models';

type SerializableDate = Date | string;

type ServicoLike = {
  id: string;
  nome: string;
  duracao: number;
  preco: { toNumber?: () => number } | number | string;
  foto: string | null;
  color: string;
  ativo?: boolean;
};

type AgendamentoLike = {
  id: string;
  data: SerializableDate;
  fim?: SerializableDate;
  status?: string;
  valor?: { toNumber?: () => number } | number | string;
  servico: {
    id: string;
    nome: string;
    preco: { toNumber?: () => number } | number | string;
    foto?: string | null;
  };
  funcionario: {
    id: string;
    nome: string;
    foto: string | null;
    telefone?: string | null;
  };
};

function toNumber(value: { toNumber?: () => number } | number | string) {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string') {
    return Number(value);
  }

  return value.toNumber?.() ?? Number(value);
}

function toIsoString(value: SerializableDate) {
  return value instanceof Date ? value.toISOString() : value;
}

export function serializeServico(servico: ServicoLike): ServicoClientData {
  return {
    id: servico.id,
    nome: servico.nome,
    duracao: servico.duracao,
    preco: toNumber(servico.preco),
    foto: servico.foto,
    color: servico.color,
    ativo: servico.ativo
  };
}

export function serializeAgendamento(
  agendamento: AgendamentoLike
): AgendamentoItemData {
  return {
    id: agendamento.id,
    data: toIsoString(agendamento.data),
    fim: agendamento.fim ? toIsoString(agendamento.fim) : undefined,
    status: agendamento.status,
    valor: agendamento.valor ? toNumber(agendamento.valor) : undefined,
    servico: {
      id: agendamento.servico.id,
      nome: agendamento.servico.nome,
      preco: toNumber(agendamento.servico.preco),
      foto: agendamento.servico.foto
    },
    funcionario: {
      id: agendamento.funcionario.id,
      nome: agendamento.funcionario.nome,
      foto: agendamento.funcionario.foto,
      telefone: agendamento.funcionario.telefone
    }
  };
}
