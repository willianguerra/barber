'use server';

import prisma from '@/app/_lib/prisma';

export const getPrincipal = async (id: any) => {
	if (Number(id)) {
		return await prisma.hero.findUnique({
			where: {
				id: Number(id),
			},
		});
	}
	return {
		id: 0,
		descricao: '',
		imagem: '',
		botao: '',
		link: '',
		createdAt: new Date(),
	};
};

export const getPrincipais = async () => {
	const hero = await prisma.hero.findMany();

	return hero;
};
