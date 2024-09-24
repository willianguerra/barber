import { z } from 'zod';

export const FuncionariosSchema = z.object({
	nome: z.string().min(1, { message: 'Informe um Nome válido.' }),
	atividade: z.string().min(1, { message: 'Informe uma Atividade válida.' }),
	descricao: z.string().min(1, { message: 'Informe uma Descrição válida.' }),
	oab: z.string().min(1, { message: 'Informe o Codigo OAB válido.' }),
});

export type Funcionarios = z.output<typeof FuncionariosSchema>