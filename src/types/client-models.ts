export type FuncionarioClientData = {
  id: string;
  nome: string;
  email?: string;
  foto: string | null;
  telefone: string | null;
  ativo?: boolean;
};

export type ServicoClientData = {
  id: string;
  nome: string;
  duracao: number;
  preco: number;
  foto: string | null;
  color: string;
  ativo?: boolean;
};

export type AgendamentoItemData = {
  id: string;
  data: string;
  fim?: string;
  status?: string;
  valor?: number;
  servico: {
    id: string;
    nome: string;
    preco: number;
    foto?: string | null;
  };
  funcionario: {
    id: string;
    nome: string;
    foto: string | null;
    telefone?: string | null;
  };
};
