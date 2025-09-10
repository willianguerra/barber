'use server';

import prisma from '@/lib/prisma';

export const BuscarFuncionarios = async () => {
  const funcionarios = await prisma.funcionario.findMany();
  return funcionarios;
};

export const BuscarFuncionario = async (funcionarioId: string) => {
  return await prisma.funcionario.findUnique({
    where: {
      id: funcionarioId
    }
  });
};
