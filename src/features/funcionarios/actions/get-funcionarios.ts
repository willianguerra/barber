'use server';

import prisma from '@/lib/prisma';

export const BuscarFuncionarios = async () => {
  const funcionarios = await prisma.funcionario.findMany({
    where: {
      ativo: true
    }
  });
  return funcionarios;
};

export const BuscarFuncionario = async (funcionarioId: string) => {
  return await prisma.funcionario.findFirst({
    where: {
      id: funcionarioId,
      ativo: true
    }
  });
};
