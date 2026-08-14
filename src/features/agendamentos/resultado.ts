/**
 * Resultado das server actions de agendamento.
 *
 * As actions **não lançam** para erros de domínio ("horário já ocupado",
 * "fora do expediente"): o Next redige mensagens de exceção em produção,
 * substituindo-as por um texto genérico com digest. Devolver o erro como valor
 * é a única forma de a mensagem escrita para o usuário chegar de fato até ele.
 *
 * Exceções continuam existindo para o que é realmente inesperado — essas devem
 * mesmo virar erro genérico e ficar registradas no servidor.
 */
export type ResultadoAgendamento =
  | { ok: true; id: string }
  | { ok: false; erro: string };

export const ERRO_GENERICO =
  'Não foi possível concluir o agendamento. Tente novamente.';
