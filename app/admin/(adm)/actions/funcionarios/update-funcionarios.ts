'use server';

import prisma from '@/app/_lib/prisma';

interface UpdateFuncionariosProps {
  id: number
  imagem: string
}

export const updateFuncionarios = async (params: UpdateFuncionariosProps) => {
	try {
		const funcionario = await prisma.funcionarios.update({
			where: { id: params.id },
			data: { imagem: params.imagem },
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
