import { z } from 'zod';

export const eventSchema = z.object({
  usuarioId: z.string().min(1, 'Usuário é obrigatório'),
  funcionarioId: z.string().min(1, 'Funcionário é obrigatório'),
  servicoId: z.string().min(1, 'Serviço é obrigatório'),
  startDate: z.date(),
  startTime: z.object({
    hour: z.number(),
    minute: z.number()
  }),
  observacao: z.string().optional()
});

export type TEventFormData = z.infer<typeof eventSchema>;
