'use server';

import prisma from '@/app/_lib/prisma';

interface DeleteFuncionariosProps {
  id: number
}

export const deleteFuncionarios = async (params: DeleteFuncionariosProps) => {
	try {
		const funcionario = await prisma.funcionarios.delete({
			where: { id: params.id },
		});

		if (funcionario) {
			return true;
		}

		return false;
	} catch (error) {
		console.error(error);
		return false;
	}
};
