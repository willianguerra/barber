/**
 * Nomes dos dias da semana, indexados como `Date.getDay()` (0 = domingo).
 *
 * Vive fora de `configuracao.ts` para poder ser importado por componentes de
 * cliente — aquele módulo puxa o Prisma junto.
 */
export const DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
] as const;

export const DIAS_SEMANA_CURTO = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb'
] as const;
