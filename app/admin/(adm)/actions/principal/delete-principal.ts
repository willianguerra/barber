'use server';

import prisma from '@/app/_lib/prisma';

interface DeleteFuncionariosProps {
  id: number
}

export const deletePrincipal = async (params: DeleteFuncionariosProps) => {
	try {
		const hero = await prisma.hero.delete({
			where: { id: params.id },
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
