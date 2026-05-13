'use server';

import prisma from '@/lib/prisma';

export const BuscarServicos = async () => {
  const servicos = await prisma.servico.findMany({
    where: {
      ativo: true
    }
  });
  return servicos.map((servico) => {
    return {
      ...servico,
      preco: Number(servico.preco) // Converte Decimal para number
    };
  });
};

export const BuscarServico = async (servicoId: string) => {
  return await prisma.servico.findFirst({
    where: {
      id: servicoId,
      ativo: true
    }
  });
};
