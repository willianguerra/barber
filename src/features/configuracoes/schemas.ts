import { z } from 'zod';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null));

const HEX = /^#[0-9a-fA-F]{6}$/;

const cor = z.string().trim().regex(HEX, 'Use uma cor no formato #RRGGBB');

/** "HH:MM" em 24h. */
export const HORA_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const hora = z.string().trim().regex(HORA_REGEX, 'Use o formato HH:MM');

export const empresaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da barbearia.').max(120),
  nomeFantasia: textoOpcional(120),
  descricao: textoOpcional(2000),

  telefone: textoOpcional(20),
  whatsapp: textoOpcional(20),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : null))
    .refine(
      (valor) => valor === null || z.string().email().safeParse(valor).success,
      'Email inválido.'
    ),

  endereco: textoOpcional(160),
  numero: textoOpcional(20),
  complemento: textoOpcional(80),
  bairro: textoOpcional(80),
  cidade: textoOpcional(80),
  estado: textoOpcional(2),
  cep: textoOpcional(9),

  instagram: textoOpcional(80),
  site: textoOpcional(160),

  timezone: z.string().trim().min(1).max(64),
  moeda: z.string().trim().length(3, 'Use o código de 3 letras, ex.: BRL')
});

export type EmpresaFormValues = z.input<typeof empresaSchema>;

export const aparenciaSchema = z.object({
  primaryColor: cor,
  secondaryColor: cor,
  accentColor: cor,
  themeMode: z.enum(['claro', 'escuro', 'sistema']),
  borderRadius: z.enum([
    '0rem',
    '0.25rem',
    '0.5rem',
    '0.75rem',
    '1rem',
    '1.5rem'
  ]),
  welcomeMessage: textoOpcional(200)
});

export type AparenciaFormValues = z.input<typeof aparenciaSchema>;

export const agendamentoConfigSchema = z
  .object({
    intervaloSlotsMinutos: z.coerce
      .number()
      .int()
      .min(5, 'Mínimo de 5 minutos.')
      .max(120, 'Máximo de 120 minutos.'),
    antecedenciaMinimaMin: z.coerce
      .number()
      .int()
      .min(0)
      .max(60 * 24 * 7),
    janelaMaximaDias: z.coerce
      .number()
      .int()
      .min(1, 'Permita ao menos 1 dia.')
      .max(365),
    permitirCancelamento: z.coerce.boolean(),
    antecedenciaCancelaMin: z.coerce
      .number()
      .int()
      .min(0)
      .max(60 * 24 * 7),
    permitirReagendamento: z.coerce.boolean(),
    antecedenciaReagendaMin: z.coerce
      .number()
      .int()
      .min(0)
      .max(60 * 24 * 7),
    confirmacaoAutomatica: z.coerce.boolean(),
    permitirEscolherProfissional: z.coerce.boolean(),
    permitirQualquerProfissional: z.coerce.boolean(),
    permitirAgendamentoSemLogin: z.coerce.boolean(),
    exibirPreco: z.coerce.boolean(),
    exibirDuracao: z.coerce.boolean(),
    exibirAvaliacoesPublicas: z.coerce.boolean(),
    mensagemPosConfirmacao: textoOpcional(500)
  })
  .refine(
    (dados) =>
      dados.permitirEscolherProfissional || dados.permitirQualquerProfissional,
    {
      message:
        'Permita escolher o profissional ou a opção "qualquer profissional" — sem uma das duas o cliente não consegue agendar.',
      path: ['permitirEscolherProfissional']
    }
  );

export type AgendamentoConfigFormValues = z.input<
  typeof agendamentoConfigSchema
>;

export const intervaloHorarioSchema = z
  .object({
    diaSemana: z.coerce.number().int().min(0).max(6),
    inicio: hora,
    fim: hora
  })
  .refine((dados) => dados.inicio < dados.fim, {
    message: 'O horário final precisa ser depois do inicial.',
    path: ['fim']
  });

export const horariosFuncionamentoSchema = z
  .object({
    intervalos: z.array(intervaloHorarioSchema).max(21)
  })
  .superRefine((dados, ctx) => {
    // Dois intervalos sobrepostos no mesmo dia deixariam a geração de slots
    // ambígua — melhor barrar já no formulário.
    const porDia = new Map<number, { inicio: string; fim: string }[]>();

    dados.intervalos.forEach((intervalo) => {
      const lista = porDia.get(intervalo.diaSemana) ?? [];
      lista.push(intervalo);
      porDia.set(intervalo.diaSemana, lista);
    });

    porDia.forEach((lista, diaSemana) => {
      const ordenada = [...lista].sort((a, b) =>
        a.inicio.localeCompare(b.inicio)
      );

      for (let i = 1; i < ordenada.length; i += 1) {
        if (ordenada[i].inicio < ordenada[i - 1].fim) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Há intervalos sobrepostos no dia ${diaSemana}.`,
            path: ['intervalos']
          });
          return;
        }
      }
    });
  });

export type HorariosFuncionamentoValues = z.input<
  typeof horariosFuncionamentoSchema
>;

export const disponibilidadeSchema = z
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

    porDia.forEach((lista, diaSemana) => {
      const ordenada = [...lista].sort((a, b) =>
        a.inicio.localeCompare(b.inicio)
      );

      for (let i = 1; i < ordenada.length; i += 1) {
        if (ordenada[i].inicio < ordenada[i - 1].fim) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Há intervalos sobrepostos no dia ${diaSemana}.`,
            path: ['intervalos']
          });
          return;
        }
      }
    });
  });

export const notificacoesSchema = z.object({
  preferencias: z
    .array(
      z.object({
        evento: z.enum([
          'AGENDAMENTO_CRIADO',
          'AGENDAMENTO_CONFIRMADO',
          'AGENDAMENTO_REAGENDADO',
          'AGENDAMENTO_CANCELADO',
          'AGENDAMENTO_CONCLUIDO',
          'LEMBRETE_24H',
          'LEMBRETE_2H',
          'PEDIDO_AVALIACAO'
        ]),
        canal: z.enum(['EMAIL', 'WHATSAPP']),
        ativo: z.coerce.boolean()
      })
    )
    .max(32)
});
