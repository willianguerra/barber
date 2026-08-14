import { cache } from 'react';
import type {
  ConfiguracaoAgendamento,
  ConfiguracaoEmpresa,
  HorarioFuncionamento
} from '@prisma/client';

import prisma from '@/lib/prisma';

/**
 * Esta instalação atende **uma única barbearia**. As configurações vivem em
 * tabelas de linha única identificadas por `SINGLETON_ID`; os getters abaixo
 * criam a linha na primeira leitura, então a aplicação nunca precisa tratar
 * "configuração ausente".
 *
 * Os getters são embrulhados em `cache()` do React: dentro de uma mesma
 * requisição a configuração é lida do banco no máximo uma vez.
 */
export const SINGLETON_ID = 'singleton';

export type EmpresaConfig = ConfiguracaoEmpresa;
export type AgendamentoConfig = ConfiguracaoAgendamento;

/**
 * Lê a linha única, criando-a apenas na primeira vez.
 *
 * Um `upsert` direto resolveria em uma chamada, mas seria uma **escrita a cada
 * requisição** — em uma página de agendamento isso vira carga de escrita
 * constante no banco à toa. Aqui o caminho comum é um `findUnique`; a criação
 * só acontece uma vez na vida da instalação.
 */
async function lerOuCriar<T>(
  ler: () => Promise<T | null>,
  criar: () => Promise<T>
): Promise<T> {
  const existente = await ler();

  if (existente) {
    return existente;
  }

  try {
    return await criar();
  } catch {
    // Duas requisições simultâneas podem tentar criar ao mesmo tempo; a que
    // perdeu a corrida encontra a linha já gravada.
    const aposCorrida = await ler();

    if (!aposCorrida) {
      throw new Error('Não foi possível carregar a configuração.');
    }

    return aposCorrida;
  }
}

export const getConfiguracaoEmpresa = cache(
  async (): Promise<EmpresaConfig> =>
    lerOuCriar(
      () =>
        prisma.configuracaoEmpresa.findUnique({ where: { id: SINGLETON_ID } }),
      () => prisma.configuracaoEmpresa.create({ data: { id: SINGLETON_ID } })
    )
);

export const getConfiguracaoAgendamento = cache(
  async (): Promise<AgendamentoConfig> =>
    lerOuCriar(
      () =>
        prisma.configuracaoAgendamento.findUnique({
          where: { id: SINGLETON_ID }
        }),
      () =>
        prisma.configuracaoAgendamento.create({ data: { id: SINGLETON_ID } })
    )
);

export const getHorariosFuncionamento = cache(
  async (): Promise<HorarioFuncionamento[]> =>
    prisma.horarioFuncionamento.findMany({
      orderBy: [{ diaSemana: 'asc' }, { inicio: 'asc' }]
    })
);

export { DIAS_SEMANA, DIAS_SEMANA_CURTO } from '@/lib/dias-semana';

/** Endereço em uma linha, omitindo as partes não preenchidas. */
export function enderecoCompleto(empresa: EmpresaConfig): string | null {
  const linha1 = [empresa.endereco, empresa.numero].filter(Boolean).join(', ');
  const partes = [
    [linha1, empresa.complemento].filter(Boolean).join(' - '),
    empresa.bairro,
    [empresa.cidade, empresa.estado].filter(Boolean).join('/'),
    empresa.cep
  ].filter((parte) => parte && parte.length > 0);

  return partes.length > 0 ? partes.join(', ') : null;
}

/** Nome que deve aparecer para o público (fantasia tem prioridade). */
export function nomeExibicao(empresa: EmpresaConfig): string {
  return empresa.nomeFantasia?.trim() || empresa.nome;
}
