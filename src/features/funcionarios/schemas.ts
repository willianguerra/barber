import { z } from 'zod';

import { allowedColors } from '@/calendar/types';
import { intervaloHorarioSchema } from '@/features/configuracoes/schemas';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null));

export const funcionarioSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do profissional.').max(120),
  email: z
    .string()
    .trim()
    .email('Informe um email válido.')
    .max(160)
    .toLowerCase(),
  telefone: textoOpcional(20),
  cargo: textoOpcional(80),
  bio: textoOpcional(1000),
  cor: z.enum(allowedColors, { message: 'Selecione uma cor.' }),
  /**
   * Percentual de comissão. Opcional — e "em branco" precisa virar `null`,
   * não `0`: `z.coerce.number()` converte `''` em `0`, o que faria um campo
   * deixado vazio salvar uma comissão de 0% em vez de nenhuma. Por isso o
   * vazio é descartado antes da coerção.
   */
  comissao: z.preprocess(
    (valor) =>
      valor === '' || valor === null || valor === undefined ? null : valor,
    z.coerce
      .number()
      .min(0, 'A comissão não pode ser negativa.')
      .max(100, 'A comissão não pode passar de 100%.')
      .nullable()
  ),
  ativo: z.coerce.boolean(),
  servicoIds: z.array(z.string().uuid()).default([])
});

/**
 * Tipo do formulário.
 *
 * `z.input` não serve aqui: `z.preprocess` faz o campo `comissao` entrar como
 * `unknown`, o que quebraria o `value` do input controlado. O formulário
 * trabalha com o que o `<input type="number">` realmente produz — número ou
 * string vazia.
 */
export type FuncionarioFormValues = Omit<
  z.input<typeof funcionarioSchema>,
  'comissao'
> & {
  comissao: number | string;
};

export const criarFuncionarioSchema = funcionarioSchema;

export const atualizarFuncionarioSchema = z.object({
  id: z.string().uuid(),
  dados: funcionarioSchema
});

/**
 * Jornada semanal do profissional. Aceita vários intervalos no mesmo dia
 * (ex.: 08:00→12:00 e 13:30→18:00) e barra sobreposições.
 */
export const jornadaSchema = z
  .object({
    funcionarioId: z.string().uuid(),
    intervalos: z.array(intervaloHorarioSchema).max(21)
  })
  .superRefine((dados, ctx) => {
    const porDia = new Map<number, { inicio: string; fim: string }[]>();

    dados.intervalos.forEach((intervalo) => {
      const lista = porDia.get(intervalo.diaSemana) ?? [];
      lista.push(intervalo);
      porDia.set(intervalo.diaSemana, lista);
    });

    porDia.forEach((lista) => {
      const ordenada = [...lista].sort((a, b) =>
        a.inicio.localeCompare(b.inicio)
      );

      for (let i = 1; i < ordenada.length; i += 1) {
        if (ordenada[i].inicio < ordenada[i - 1].fim) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Há intervalos sobrepostos na jornada. Ajuste os horários.',
            path: ['intervalos']
          });
          return;
        }
      }
    });
  });

export const TIPOS_BLOQUEIO = ['HORARIO', 'DIA', 'PERIODO', 'FERIAS'] as const;

export const bloqueioSchema = z
  .object({
    funcionarioId: z.string().uuid(),
    inicio: z.coerce.date(),
    fim: z.coerce.date(),
    tipo: z.enum(TIPOS_BLOQUEIO),
    motivo: textoOpcional(200)
  })
  .refine((dados) => dados.inicio < dados.fim, {
    message: 'O fim precisa ser depois do início.',
    path: ['fim']
  });

export type BloqueioFormValues = z.input<typeof bloqueioSchema>;
