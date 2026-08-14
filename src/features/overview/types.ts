export type PeriodoDashboard = 'hoje' | '7d' | '30d' | 'mes' | 'personalizado';

export type DashboardData = {
  periodo: { inicio: string; fim: string };
  cards: {
    faturamentoHoje: number;
    faturamentoMes: number;
    faturamentoPeriodo: number;
    agendamentosHoje: number;
    agendamentosMes: number;
    ticketMedio: number;
    novosClientes: number;
    cancelamentos: number;
    faltas: number;
    concluidos: number;
    pagamentosPendentes: { total: number; quantidade: number };
  };
  serieDiaria: { data: string; agendamentos: number; faturamento: number }[];
  horariosMaisProcurados: { hora: string; total: number }[];
  servicosMaisRealizados: {
    id: string;
    nome: string;
    color: string;
    total: number;
    valor: number;
  }[];
  faturamentoPorProfissional: {
    id: string;
    nome: string;
    cor: string;
    total: number;
    valor: number;
  }[];
  porMetodoPagamento: {
    metodo: string;
    total: number;
    quantidade: number;
  }[];
  proximosAtendimentos: {
    id: string;
    data: string;
    status: string;
    valor: number;
    cliente: {
      id: string;
      nome: string;
      foto: string | null;
      telefone: string | null;
    };
    funcionario: { id: string; nome: string };
    servico: { id: string; nome: string; color: string };
  }[];
};

export const ROTULOS_METODO: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'Pix',
  CARTAO_CREDITO: 'Crédito',
  CARTAO_DEBITO: 'Débito',
  ONLINE: 'Online',
  OUTRO: 'Outro',
  NAO_INFORMADO: 'Não informado'
};

export const ROTULOS_STATUS: Record<string, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
  NAO_COMPARECEU: 'Não compareceu'
};

export function formatarMoeda(valor: number, moeda = 'BRL') {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: moeda
  }).format(valor);
}
