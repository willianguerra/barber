'use server';

import prisma from '@/app/_lib/prisma';

export const getFuncionario = async (id: any) => {
	if (Number(id)) {
		return await prisma.funcionarios.findUnique({
			where: {
				id: Number(id),
			},
		});
	}
	return {
		id: 0,
		nome: '',
		oab: '',
		atividade: '',
		imagem: '',
		descricao: '',
		createdAt: new Date(),
	};
};

export const getFuncionarios = async () => {
	const functionarios = await prisma.funcionarios.findMany();

	return functionarios;
};
