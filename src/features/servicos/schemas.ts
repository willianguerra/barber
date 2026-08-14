import { z } from 'zod';

import { allowedColors } from '@/calendar/types';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null));

export const servicoSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do serviço.').max(120),
  descricao: textoOpcional(1000),
  categoriaId: z
    .string()
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null)),
  duracao: z.coerce
    .number()
    .int('Use minutos inteiros.')
    .min(5, 'A duração mínima é de 5 minutos.')
    .max(600, 'A duração máxima é de 600 minutos.'),
  /** Tempo de limpeza/preparo depois do atendimento. */
  intervaloApos: z.coerce
    .number()
    .int('Use minutos inteiros.')
    .min(0)
    .max(120, 'O intervalo máximo é de 120 minutos.'),
  preco: z.coerce
    .number()
    .min(0, 'O preço não pode ser negativo.')
    .max(99999.99, 'Preço acima do limite.'),
  color: z.enum(allowedColors, { message: 'Selecione uma cor.' }),
  ativo: z.coerce.boolean(),
  /** Profissionais habilitados a executar o serviço. */
  funcionarioIds: z.array(z.string().uuid()).default([])
});

export type ServicoFormValues = z.input<typeof servicoSchema>;

export const criarServicoSchema = servicoSchema;

export const atualizarServicoSchema = z.object({
  id: z.string().uuid(),
  dados: servicoSchema
});

export const categoriaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da categoria.').max(60),
  descricao: textoOpcional(200)
});

export type CategoriaFormValues = z.input<typeof categoriaSchema>;

export const atualizarCategoriaSchema = z.object({
  id: z.string().uuid(),
  dados: categoriaSchema
});

export const removerCategoriaSchema = z.object({
  id: z.string().uuid()
});
