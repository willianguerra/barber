import { z } from 'zod';

export const PrincipalSchema = z.object({
	descricao: z.string().min(1, { message: 'Informe uma Descrição válida.' }),
	botao: z.string().min(1, { message: 'Informe o Codigo OAB válido.' }),
	link: z.string().min(1, { message: 'Informe o Codigo OAB válido.' }),
});

export type Principal = z.output<typeof PrincipalSchema>