import { z } from 'zod';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null));

export const clienteSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do cliente.').max(120),
  telefone: z
    .string()
    .trim()
    .min(8, 'Informe um telefone válido.')
    .max(20)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null)),
  whatsapp: textoOpcional(20),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((valor) =>
      valor && valor.length > 0 ? valor.toLowerCase() : null
    )
    .refine(
      (valor) => valor === null || z.string().email().safeParse(valor).success,
      'Email inválido.'
    ),
  observacoes: textoOpcional(2000)
});

export type ClienteFormValues = z.input<typeof clienteSchema>;

export const criarClienteSchema = clienteSchema.refine(
  (dados) => Boolean(dados.telefone || dados.email),
  {
    message:
      'Informe ao menos telefone ou email para conseguir avisar o cliente.',
    path: ['telefone']
  }
);

export const atualizarClienteSchema = z.object({
  id: z.string().uuid(),
  dados: clienteSchema
});

/**
 * Normaliza o telefone para comparação: só dígitos, sem o código do país.
 *
 * É o que permite reconhecer que "(11) 99999-9999", "11999999999" e
 * "+55 11 99999-9999" são o mesmo cliente na hora de evitar cadastro duplicado.
 */
export function normalizarTelefone(
  telefone: string | null | undefined
): string | null {
  if (!telefone) {
    return null;
  }

  const digitos = telefone.replace(/\D/g, '');

  if (digitos.length === 0) {
    return null;
  }

  // Números brasileiros com DDI: 55 + DDD (2) + número (8 ou 9).
  if (digitos.length > 11 && digitos.startsWith('55')) {
    return digitos.slice(2);
  }

  return digitos;
}
