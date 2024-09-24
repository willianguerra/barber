'use server';

import prisma from '@/app/_lib/prisma';

interface UpdateFuncionariosProps {
  id: number
  imagem: string
}

export const updatePrincipal = async (params: UpdateFuncionariosProps) => {
	try {
		const hero = await prisma.hero.update({
			where: { id: params.id },
			data: { imagem: params.imagem },
		});

		if (hero) {
			return true;
		}

		return false;
	} catch (error) {
		console.error(error);
		return false;
	}
};
