import prisma from '@/lib/prisma';

/**
 * Catálogo do fluxo público de agendamento.
 *
 * Só o que é agendável entra: serviço ativo **com ao menos um profissional
 * ativo habilitado**. Um serviço sem ninguém que o execute não pode ser
 * marcado — oferecê-lo na primeira etapa só levaria o cliente a um beco sem
 * saída na segunda.
 */

export type ProfissionalPublico = {
  id: string;
  nome: string;
  foto: string | null;
  cargo: string | null;
};

export type ServicoPublico = {
  id: string;
  nome: string;
  descricao: string | null;
  duracao: number;
  preco: number;
  foto: string | null;
  color: string;
  categoria: { id: string; nome: string } | null;
  profissionais: ProfissionalPublico[];
};

export async function listarCatalogoPublico(): Promise<ServicoPublico[]> {
  const servicos = await prisma.servico.findMany({
    where: {
      ativo: true,
      funcionarios: { some: { ativo: true } }
    },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    select: {
      id: true,
      nome: true,
      descricao: true,
      duracao: true,
      preco: true,
      foto: true,
      color: true,
      categoria: { select: { id: true, nome: true } },
      funcionarios: {
        where: { ativo: true },
        orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
        select: { id: true, nome: true, foto: true, cargo: true }
      }
    }
  });

  return servicos.map((servico) => ({
    id: servico.id,
    nome: servico.nome,
    descricao: servico.descricao,
    duracao: servico.duracao,
    // `Decimal` do Prisma não atravessa a fronteira servidor → cliente.
    preco: Number(servico.preco),
    foto: servico.foto,
    color: servico.color,
    categoria: servico.categoria,
    profissionais: servico.funcionarios
  }));
}
