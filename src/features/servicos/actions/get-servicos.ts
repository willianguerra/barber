'use server';

import prisma from '@/lib/prisma';

export const BuscarServicos = async () => {
  const servicos = await prisma.servico.findMany();
  return servicos.map((servico) => {
    return {
      ...servico,
      preco: Number(servico.preco) // Converte Decimal para number
    };
  });
};

export const BuscarServico = async (servicoId: string) => {
  return await prisma.servico.findUnique({
    where: {
      id: servicoId
    }
  });
};
