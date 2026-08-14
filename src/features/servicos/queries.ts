import prisma from '@/lib/prisma';

export type ServicoLinha = {
  id: string;
  nome: string;
  descricao: string | null;
  foto: string | null;
  color: string;
  duracao: number;
  intervaloApos: number;
  preco: number;
  ativo: boolean;
  categoria: { id: string; nome: string } | null;
  funcionarios: { id: string; nome: string }[];
  /** Quantos atendimentos já foram concluídos com este serviço. */
  realizados: number;
};

/**
 * Lista serviços para a gestão — **inclusive os inativos**.
 *
 * A listagem antiga filtrava `ativo: true`, o que fazia um serviço desativado
 * desaparecer do painel sem forma de reativá-lo.
 */
export async function listarServicos(): Promise<ServicoLinha[]> {
  const [servicos, realizados] = await Promise.all([
    prisma.servico.findMany({
      orderBy: [{ ativo: 'desc' }, { ordem: 'asc' }, { nome: 'asc' }],
      include: {
        categoria: { select: { id: true, nome: true } },
        funcionarios: {
          where: { ativo: true },
          select: { id: true, nome: true },
          orderBy: { nome: 'asc' }
        }
      }
    }),
    prisma.agendamento.groupBy({
      by: ['servicoId'],
      where: { status: 'CONCLUIDO' },
      _count: { _all: true }
    })
  ]);

  const contagem = new Map(
    realizados.map((item) => [item.servicoId, item._count._all])
  );

  return servicos.map((servico) => ({
    id: servico.id,
    nome: servico.nome,
    descricao: servico.descricao,
    foto: servico.foto,
    color: servico.color,
    duracao: servico.duracao,
    intervaloApos: servico.intervaloApos,
    preco: Number(servico.preco),
    ativo: servico.ativo,
    categoria: servico.categoria,
    funcionarios: servico.funcionarios,
    realizados: contagem.get(servico.id) ?? 0
  }));
}

export async function obterServico(id: string) {
  const servico = await prisma.servico.findUnique({
    where: { id },
    include: { funcionarios: { select: { id: true } } }
  });

  if (!servico) {
    return null;
  }

  return {
    id: servico.id,
    nome: servico.nome,
    descricao: servico.descricao,
    categoriaId: servico.categoriaId,
    duracao: servico.duracao,
    intervaloApos: servico.intervaloApos,
    preco: Number(servico.preco),
    color: servico.color,
    foto: servico.foto,
    ativo: servico.ativo,
    funcionarioIds: servico.funcionarios.map((f) => f.id)
  };
}

export async function listarCategorias() {
  return prisma.categoriaServico.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    select: { id: true, nome: true }
  });
}

export type CategoriaLinha = {
  id: string;
  nome: string;
  descricao: string | null;
  servicos: number;
};

/**
 * Categorias com a contagem de serviços.
 *
 * A contagem é o que permite dizer *por que* uma categoria não pode ser
 * excluída, em vez de apenas recusar a ação.
 */
export async function listarCategoriasParaGestao(): Promise<CategoriaLinha[]> {
  const categorias = await prisma.categoriaServico.findMany({
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    select: {
      id: true,
      nome: true,
      descricao: true,
      _count: { select: { servicos: true } }
    }
  });

  return categorias.map((categoria) => ({
    id: categoria.id,
    nome: categoria.nome,
    descricao: categoria.descricao,
    servicos: categoria._count.servicos
  }));
}

/** Profissionais ativos, para marcar quem executa cada serviço. */
export async function listarProfissionaisAtivos() {
  return prisma.funcionario.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    select: { id: true, nome: true, foto: true }
  });
}
